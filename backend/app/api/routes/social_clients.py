import os
import io
import zipfile
import xml.etree.ElementTree as ET
import uuid
import sqlite3
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.auth import User
from app.core.dependencies import get_current_user
from app.ai.providers.factory import get_ai_provider

router = APIRouter(prefix="/api/social-clients", tags=["Social Media Clients"])

DB_PATH = "data/app.db"


def _init_tables():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS social_clients (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL,
            name TEXT NOT NULL,
            industry TEXT DEFAULT '',
            website TEXT DEFAULT '',
            geography TEXT DEFAULT '',
            tone TEXT DEFAULT '',
            restrictions TEXT DEFAULT '',
            posting_windows TEXT DEFAULT '',
            notes TEXT DEFAULT '',
            created_at TEXT NOT NULL
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS social_client_posts (
            id TEXT PRIMARY KEY,
            client_id TEXT NOT NULL,
            organization_id TEXT NOT NULL,
            platform TEXT NOT NULL,
            topic TEXT NOT NULL,
            content TEXT NOT NULL,
            chat_history TEXT DEFAULT '[]',
            created_at TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()


_init_tables()


class SocialClientCreate(BaseModel):
    name: str
    industry: str = ""
    website: str = ""
    geography: str = ""
    tone: str = ""
    restrictions: str = ""
    posting_windows: str = ""
    notes: str = ""


class SocialClientPostCreate(BaseModel):
    platform: str
    topic: str
    content: str
    chat_history: str = "[]"


class GenerateCaptionsRequest(BaseModel):
    content: str
    topic: str = ""
    social_client_id: Optional[str] = None
    provider: Optional[str] = None


@router.post("/generate-captions")
async def generate_multi_platform_captions(
    data: GenerateCaptionsRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    client_block = "No specific client selected. Keep copy natural, human, and SEO-friendly."
    if data.social_client_id:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        row = conn.execute(
            "SELECT * FROM social_clients WHERE id = ? AND organization_id = ?",
            (data.social_client_id, current_user.organization_id),
        ).fetchone()
        conn.close()
        if row:
            c = dict(row)
            client_block = (
                f"Client: {c.get('name')} | Industry: {c.get('industry')} | Website: {c.get('website')}\n"
                f"Geography: {c.get('geography')} | Tone: {c.get('tone')}\n"
                f"Restrictions: {c.get('restrictions')}\n"
                f"Default Posting Windows: {c.get('posting_windows')}\n"
                f"Notes: {c.get('notes')}"
            )

    prompt = f"""You are a senior social media strategist. Based on the finalized content below and the Client Brief, generate platform-optimized captions for ALL platforms.

CLIENT BRIEF:
{client_block}

FINALIZED CONTENT / TOPIC ({data.topic}):
{data.content[:3500]}

STRICT PLATFORM RULES:
1. "instagram": Caption followed by a standalone "." on a new line, then a separate SEO keywords line, then another standalone "." on a new line, then up to 5 relevant hashtags.
2. "facebook": Natural, engaging caption with relevant keywords, clear CTA, and up to 5 relevant hashtags.
3. "linkedin": Practical business insight, concrete tone, selective hashtags (optional, max 3).
4. "gbp" (Google Business Profile): NO hashtags at all. Natural local SEO, correct service area, and CTA (keep under 500 characters).
5. "pinterest": Descriptive keyword-focused Pin Title + searchable description + destination URL if known.
6. "x": Concise natural copy strictly under 280 characters including spaces/hashtags.
7. "youtube_shorts": Search-friendly Title + Description + comma-separated Tags.
8. "recommended_posting_time": Recommend best posting time based on the client's Default Posting Windows (prioritize Tue/Wed/Thu).

Return ONLY valid JSON with keys:
"instagram", "facebook", "linkedin", "gbp", "pinterest", "x", "youtube_shorts", "recommended_posting_time"."""

    ai_provider = await get_ai_provider(
        provider_slug=data.provider,
        org_id=current_user.organization_id,
        db=db,
    )
    res = await ai_provider.generate_structured(prompt)
    return res


@router.post("/extract-brief")
async def extract_client_brief(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Accepts PDF, PPT/PPTX, Excel/CSV, Word, TXT, or Image files and extracts text/metadata for a Social Client."""
    filename = file.filename or "brief"
    ext = os.path.splitext(filename)[1].lower()
    content_bytes = await file.read()

    os.makedirs("uploads/client_briefs", exist_ok=True)
    saved_name = f"{uuid.uuid4().hex[:8]}_{filename}"
    saved_path = os.path.join("uploads/client_briefs", saved_name)
    with open(saved_path, "wb") as f:
        f.write(content_bytes)

    extracted = ""
    try:
        if ext == ".pdf":
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(content_bytes))
            extracted = "\n".join(page.extract_text() or "" for page in reader.pages[:15])
        elif ext in (".docx", ".doc"):
            from docx import Document
            doc = Document(io.BytesIO(content_bytes))
            extracted = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        elif ext in (".xlsx", ".xls"):
            import openpyxl
            wb = openpyxl.load_workbook(io.BytesIO(content_bytes), data_only=True)
            lines = []
            for sheet in wb.sheetnames[:5]:
                ws = wb[sheet]
                for row in ws.iter_rows(max_row=80, values_only=True):
                    vals = [str(v) for v in row if v is not None]
                    if vals:
                        lines.append(" | ".join(vals))
            extracted = "\n".join(lines)
        elif ext in (".pptx", ".ppt"):
            if ext == ".pptx":
                with zipfile.ZipFile(io.BytesIO(content_bytes)) as zf:
                    slide_texts = []
                    for name in sorted(zf.namelist()):
                        if name.startswith("ppt/slides/slide") and name.endswith(".xml"):
                            root = ET.fromstring(zf.read(name))
                            texts = [el.text for el in root.iter() if el.tag.endswith("}t") and el.text]
                            if texts:
                                slide_texts.append(" ".join(texts))
                    extracted = "\n".join(slide_texts)
            else:
                extracted = f"[Uploaded PowerPoint file: {filename}]"
        elif ext in (".txt", ".csv", ".md"):
            extracted = content_bytes.decode("utf-8", errors="ignore")
        elif ext in (".png", ".jpg", ".jpeg", ".webp", ".gif"):
            extracted = f"[Uploaded Brand Visual/Image: {filename}]"
        else:
            extracted = f"[Uploaded File: {filename}]"
    except Exception:
        extracted = f"[Uploaded File: {filename}]"

    return {
        "filename": filename,
        "saved_path": saved_path,
        "extracted_text": extracted.strip()[:4000],
    }


@router.get("")
async def list_social_clients(current_user: User = Depends(get_current_user)):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    rows = conn.execute(
        "SELECT * FROM social_clients WHERE organization_id = ? ORDER BY created_at DESC",
        (current_user.organization_id,),
    ).fetchall()
    if not rows:
        # Auto-seed social clients for newly created User/Admin workspaces
        templates = conn.execute(
            """
            SELECT name, industry, website, geography, tone, restrictions, posting_windows, notes
            FROM social_clients
            WHERE id IN (SELECT MIN(id) FROM social_clients GROUP BY name)
            ORDER BY created_at DESC
            """
        ).fetchall()
        now = datetime.now(timezone.utc).isoformat()
        for t in templates:
            conn.execute(
                """
                INSERT INTO social_clients (id, organization_id, name, industry, website, geography, tone, restrictions, posting_windows, notes, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(uuid.uuid4()),
                    current_user.organization_id,
                    t["name"],
                    t["industry"],
                    t["website"],
                    t["geography"],
                    t["tone"],
                    t["restrictions"],
                    t["posting_windows"],
                    t["notes"],
                    now,
                ),
            )
        conn.commit()
        rows = conn.execute(
            "SELECT * FROM social_clients WHERE organization_id = ? ORDER BY created_at DESC",
            (current_user.organization_id,),
        ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_social_client(
    data: SocialClientCreate,
    current_user: User = Depends(get_current_user),
):
    client_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        INSERT INTO social_clients (id, organization_id, name, industry, website, geography, tone, restrictions, posting_windows, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            client_id,
            current_user.organization_id,
            data.name,
            data.industry,
            data.website,
            data.geography,
            data.tone,
            data.restrictions,
            data.posting_windows,
            data.notes,
            now,
        ),
    )
    conn.commit()
    conn.close()
    return {**data.model_dump(), "id": client_id, "organization_id": current_user.organization_id, "created_at": now}


@router.put("/{client_id}")
async def update_social_client(
    client_id: str,
    data: SocialClientCreate,
    current_user: User = Depends(get_current_user),
):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE social_clients
        SET name = ?, industry = ?, website = ?, geography = ?, tone = ?, restrictions = ?, posting_windows = ?, notes = ?
        WHERE id = ? AND organization_id = ?
        """,
        (
            data.name,
            data.industry,
            data.website,
            data.geography,
            data.tone,
            data.restrictions,
            data.posting_windows,
            data.notes,
            client_id,
            current_user.organization_id,
        ),
    )
    if cur.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Client not found")
    conn.commit()
    conn.close()
    return {**data.model_dump(), "id": client_id, "organization_id": current_user.organization_id}


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_social_client(
    client_id: str,
    current_user: User = Depends(get_current_user),
):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute("DELETE FROM social_client_posts WHERE client_id = ? AND organization_id = ?", (client_id, current_user.organization_id))
    cur.execute("DELETE FROM social_clients WHERE id = ? AND organization_id = ?", (client_id, current_user.organization_id))
    conn.commit()
    conn.close()


@router.get("/{client_id}/posts")
async def list_client_posts(
    client_id: str,
    current_user: User = Depends(get_current_user),
):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    rows = conn.execute(
        "SELECT * FROM social_client_posts WHERE client_id = ? AND organization_id = ? ORDER BY created_at DESC",
        (client_id, current_user.organization_id),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.post("/{client_id}/posts", status_code=status.HTTP_201_CREATED)
async def save_client_post(
    client_id: str,
    data: SocialClientPostCreate,
    current_user: User = Depends(get_current_user),
):
    post_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        INSERT INTO social_client_posts (id, client_id, organization_id, platform, topic, content, chat_history, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (post_id, client_id, current_user.organization_id, data.platform, data.topic, data.content, data.chat_history, now),
    )
    conn.commit()
    conn.close()
    return {**data.model_dump(), "id": post_id, "client_id": client_id, "created_at": now}
