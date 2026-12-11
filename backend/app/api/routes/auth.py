from typing import List, Optional
import re
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.auth import User, Organization
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse
from app.core.security import verify_password, hash_password, create_access_token
from app.core.dependencies import get_current_user, require_role

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse)
async def register(data: RegisterRequest, db: AsyncSession = Depends(get_db)):
    # Check if user already exists
    stmt = select(User).where(User.email == data.email)
    res = await db.execute(stmt)
    if res.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    # Create slug for organization
    base_slug = re.sub(r"[^a-zA-Z0-9]+", "-", data.organization_name.lower()).strip("-")
    slug = base_slug or "org"
    
    # Ensure unique slug
    slug_stmt = select(Organization).where(Organization.slug == slug)
    if (await db.execute(slug_stmt)).scalar_one_or_none():
        import uuid
        slug = f"{slug}-{str(uuid.uuid4())[:6]}"

    org = Organization(
        name=data.organization_name,
        slug=slug,
        plan="pro"
    )
    db.add(org)
    await db.flush()

    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        role="editor",
        organization_id=org.id
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token({"sub": user.id, "org_id": org.id, "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))

@router.post("/login", response_model=TokenResponse)
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(User.email == data.email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email address or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your user account has been deactivated."
        )

    token = create_access_token({"sub": user.id, "org_id": user.organization_id, "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


class AdminCreateUserRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str = "editor"
    organization_name: Optional[str] = None


class AdminUpdateUserRequest(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


@router.get("/users", response_model=List[UserResponse])
async def list_users(
    current_user: User = Depends(require_role(["super_admin", "admin"])),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(User).order_by(User.created_at.desc()))
    users = res.scalars().all()
    return [UserResponse.model_validate(u) for u in users]


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def admin_create_user(
    data: AdminCreateUserRequest,
    current_user: User = Depends(require_role(["super_admin", "admin"])),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="A user with this email already exists.")

    org_name = (data.organization_name or f"{data.full_name}'s Workspace").strip()
    base_slug = re.sub(r"[^a-zA-Z0-9]+", "-", org_name.lower()).strip("-") or "org"
    slug = f"{base_slug}-{str(uuid.uuid4())[:6]}"

    org = Organization(name=org_name, slug=slug, plan="pro")
    db.add(org)
    await db.flush()

    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
        role=data.role if data.role in ("super_admin", "admin", "editor") else "editor",
        organization_id=org.id,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return UserResponse.model_validate(user)


@router.put("/users/{user_id}", response_model=UserResponse)
async def admin_update_user(
    user_id: str,
    data: AdminUpdateUserRequest,
    current_user: User = Depends(require_role(["super_admin", "admin"])),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(User).where(User.id == user_id))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    if data.email and data.email != user.email:
        dup = await db.execute(select(User).where(User.email == data.email))
        if dup.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Email already in use.")
        user.email = data.email

    if data.full_name is not None:
        user.full_name = data.full_name
    if data.role in ("super_admin", "admin", "editor"):
        user.role = data.role
    if data.is_active is not None:
        user.is_active = data.is_active
    if data.password and data.password.strip():
        user.hashed_password = hash_password(data.password.strip())

    await db.commit()
    await db.refresh(user)
    return UserResponse.model_validate(user)


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_user(
    user_id: str,
    current_user: User = Depends(require_role(["super_admin", "admin"])),
    db: AsyncSession = Depends(get_db),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own active admin account.")

    res = await db.execute(select(User).where(User.id == user_id))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    org_id = user.organization_id
    await db.delete(user)
    await db.flush()

    # If no other users belong to this organization, delete the organization (cascades its data)
    remaining = await db.execute(select(User).where(User.organization_id == org_id))
    if not remaining.scalars().first():
        org_res = await db.execute(select(Organization).where(Organization.id == org_id))
        org = org_res.scalar_one_or_none()
        if org:
            await db.delete(org)

    await db.commit()

