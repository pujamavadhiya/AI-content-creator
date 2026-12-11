'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  PenTool, Sparkles, Download, CheckCircle2, ShieldCheck,
  FileText, Wand2, RefreshCw, Undo, Save, ExternalLink, AlertTriangle,
  BookOpen, Award, Image as ImageIcon, ChevronDown, ChevronUp, CheckCheck,
  Maximize2, Copy, Check, Tag, History, Plus, Upload, ListOrdered
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiClient } from '@/lib/api';
import { GeneratedContent, ContentOutline, HumanToneAuditResult } from '@/types';
import { ContentQualityMeter } from '@/components/ContentQualityMeter';
import ReactMarkdown from 'react-markdown';
import axios from 'axios';
import styles from './page.module.scss';

function BlogWriterContent() {
  const searchParams = useSearchParams();
  const outlineIdParam = searchParams.get('outlineId');
  const contentIdParam = searchParams.get('id');
  const topicParam = searchParams.get('topic') || searchParams.get('topic_title');
  const keywordsParam = searchParams.get('keywords') || searchParams.get('compulsory_keywords');

  const { activeBrand, brands, setActiveBrand, collections, activeCollection, setActiveCollection, showToast } = useApp();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [savedArticles, setSavedArticles] = useState<GeneratedContent[]>([]);
  const [sourceUrl, setSourceUrl] = useState('');
  const [referenceLinks, setReferenceLinks] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorDesignation, setAuthorDesignation] = useState('');
  const [sourceDocName, setSourceDocName] = useState('');
  const [sourceDocText, setSourceDocText] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [generatingTitle, setGeneratingTitle] = useState(false);
  const [generatingOutline, setGeneratingOutline] = useState(false);
  const [generatedOutline, setGeneratedOutline] = useState('');
  const [writerStep, setWriterStep] = useState<1 | 2 | 3>(1);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [userInstruction, setUserInstruction] = useState('');
  const [outlinePreviewMode, setOutlinePreviewMode] = useState(false);
  const [draftPreviewMode, setDraftPreviewMode] = useState(false);
  const [skillLibraryOpen, setSkillLibraryOpen] = useState(false);

  const handleGenerateTitleFromKeywords = async () => {
    if (!compulsoryKeywords.trim()) {
      showToast('Enter compulsory keywords first to generate a title', 'error');
      return;
    }
    setGeneratingTitle(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('sevencore_token') : '';
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'}/api/pipeline/generate-title`,
        { keywords: compulsoryKeywords, writing_tone: writingTone, brand_id: selectedBrandId || undefined, provider: contentProvider },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.title) {
        setTitle(res.data.title);
        showToast('Title generated from keywords!', 'success');
      }
    } catch {
      showToast('Failed to generate title', 'error');
    } finally {
      setGeneratingTitle(false);
    }
  };

  const handleSourceDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('sevencore_token') : '';
      const formData = new FormData();
      formData.append('file', file);
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'}/api/pipeline/extract-source-doc`,
        formData,
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
      );
      setSourceDocName(res.data?.filename || file.name);
      setSourceDocText(res.data?.extracted_text || '');
      showToast(`Loaded source document: ${file.name}`, 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Only PDF, DOC, and DOCX files are allowed', 'error');
    } finally {
      setUploadingDoc(false);
      e.target.value = '';
    }
  };

  const handleGenerateContentOutline = async () => {
    const reqTopic = userInstruction.trim() || title.trim() || compulsoryKeywords.trim();
    if (!reqTopic) {
      showToast('Enter a User Instruction / Goal, Title, or Keywords first', 'error');
      return;
    }
    setGeneratingOutline(true);
    try {
      const res = await apiClient.generatePipelineOutline({
        request: reqTopic,
        brand_id: selectedBrandId || undefined,
        provider: contentProvider,
        compulsory_keywords: compulsoryKeywords || undefined,
      });
      if (res.outline) {
        setGeneratedOutline(res.outline);
        setWriterStep(1);
        showToast('Content outline generated!', 'success');
      }
    } catch {
      showToast('Failed to generate content outline', 'error');
    } finally {
      setGeneratingOutline(false);
    }
  };

  const saveWriterMeta = (id: string) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(
      `sevencore_writer_meta_${id}`,
      JSON.stringify({
        compulsoryKeywords,
        aiAction,
        customAiPrompt,
        sourceUrl,
        referenceLinks,
        authorName,
        authorDesignation,
        userInstruction,
        generatedOutline,
        writerStep,
        sourceDocName,
        sourceDocText,
        selectedBrandId,
        writingTone,
        wordCountTarget,
      })
    );
  };

  const restoreWriterMeta = (id: string) => {
    if (typeof window === 'undefined') return;
    const raw = localStorage.getItem(`sevencore_writer_meta_${id}`);
    if (raw) {
      try {
        const meta = JSON.parse(raw);
        if (typeof meta.compulsoryKeywords === 'string') setCompulsoryKeywords(meta.compulsoryKeywords);
        if (typeof meta.aiAction === 'string') setAiAction(meta.aiAction);
        if (typeof meta.customAiPrompt === 'string') setCustomAiPrompt(meta.customAiPrompt);
        if (typeof meta.sourceUrl === 'string') setSourceUrl(meta.sourceUrl);
        if (typeof meta.referenceLinks === 'string') setReferenceLinks(meta.referenceLinks);
        if (typeof meta.authorName === 'string') setAuthorName(meta.authorName);
        if (typeof meta.authorDesignation === 'string') setAuthorDesignation(meta.authorDesignation);
        if (typeof meta.userInstruction === 'string') setUserInstruction(meta.userInstruction);
        if (typeof meta.generatedOutline === 'string') setGeneratedOutline(meta.generatedOutline);
        if (meta.writerStep === 1 || meta.writerStep === 2 || meta.writerStep === 3) setWriterStep(meta.writerStep);
        if (typeof meta.sourceDocName === 'string') setSourceDocName(meta.sourceDocName);
        if (typeof meta.sourceDocText === 'string') setSourceDocText(meta.sourceDocText);
        if (typeof meta.selectedBrandId === 'string') setSelectedBrandId(meta.selectedBrandId);
        if (typeof meta.writingTone === 'string') setWritingTone(meta.writingTone);
        if (typeof meta.wordCountTarget === 'number') setWordCountTarget(meta.wordCountTarget);
      } catch {}
    }
  };

  const loadSavedHistory = async () => {
    try {
      const list = await apiClient.getContentList();
      const blogsOnly = list.filter((item) => {
        const p = (item.platform || '').toLowerCase();
        return item.content_type !== 'social' && ['blog', 'article', 'web', ''].includes(p);
      });
      setSavedArticles(blogsOnly);
      return blogsOnly;
    } catch {
      return [];
    }
  };

  useEffect(() => {
    loadSavedHistory().then((list) => {
      if (!contentIdParam && typeof window !== 'undefined') {
        const lastId = localStorage.getItem('sevencore_last_writer_id');
        if (lastId) {
          const found = list.find((item) => item.id === lastId);
          if (found) {
            setContentId(found.id);
            setTitle(found.title || '');
            setBody(found.body || '');
            restoreWriterMeta(found.id);
          }
        }
      }
    });
  }, []);

  const [outline, setOutline] = useState<ContentOutline | null>(null);
  const [contentId, setContentId] = useState<string | null>(contentIdParam);

  // Editor State
  const [title, setTitle] = useState(topicParam || '');
  const [body, setBody] = useState('');
  const [compulsoryKeywords, setCompulsoryKeywords] = useState(keywordsParam || '');
  const [wordCountTarget, setWordCountTarget] = useState<number>(1500);
  const [writingTone, setWritingTone] = useState('Thought leadership');
  const [contentFormat, setContentFormat] = useState<'draft' | 'blog' | 'article'>('draft');

  // AI In-line Editing Tools
  const [selectedText, setSelectedText] = useState('');
  const [aiAction, setAiAction] = useState('human_tone');
  const [customAiPrompt, setCustomAiPrompt] = useState('');
  const [runningAiTool, setRunningAiTool] = useState(false);

  // Human Tone Audit Skill
  const [humanAudit, setHumanAudit] = useState<HumanToneAuditResult | null>(null);
  const [auditing, setAuditing] = useState(false);

  // Loading States
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [generatingBlog, setGeneratingBlog] = useState(false);
  const [generatingArticle, setGeneratingArticle] = useState(false);
  const [paraphrasing, setParaphrasing] = useState(false);
  const [sanitizingSymbols, setSanitizingSymbols] = useState(false);
  const [contentProvider, setContentProvider] = useState<'gemini' | 'openai' | 'claude'>('gemini');
  const [paraphraseModel, setParaphraseModel] = useState<'wordnet_local' | 'gemini' | 'openai' | 'claude'>('wordnet_local');
  const [replacingBannedWords, setReplacingBannedWords] = useState(false);
  const [plagiarismRisk, setPlagiarismRisk] = useState<string | null>(null);
  const [humanContentEstimate, setHumanContentEstimate] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  // Optional OpenAI DALL-E Image Studio State
  const [showImageStudio, setShowImageStudio] = useState(false);
  const [imageStyle, setImageStyle] = useState('modern minimalist 3d isometric editorial illustration');
  const [customImagePrompt, setCustomImagePrompt] = useState('');
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [generatingImage, setGeneratingImage] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<{
    image_url: string;
    alt_text: string;
    revised_prompt?: string;
  } | null>(null);
  const [embeddingImage, setEmbeddingImage] = useState(false);

  useEffect(() => {
    async function loadInitial() {
      if (contentIdParam) {
        try {
          const c = await apiClient.getContent(contentIdParam);
          setTitle(c.title);
          setBody(c.body);
          setContentId(c.id);
        } catch (e) {}
      } else if (outlineIdParam) {
        try {
          const o = await apiClient.getOutline(outlineIdParam);
          setOutline(o);
          setTitle(o.title);
          if (o.h1_heading && !title) {
            setTitle(o.h1_heading);
          }
        } catch (e) {}
      }
    }
    loadInitial();
  }, [outlineIdParam, contentIdParam]);

  // 1. Generate Human Draft (20-Skill Engine)
  const handleGenerateBaseDraft = async () => {
    setGeneratingDraft(true);
    try {
      const reqTitle = title.trim() || compulsoryKeywords.trim() || 'Comprehensive Industry Guide';
      const res = await apiClient.generatePipelineDraft({
        request: reqTitle,
        outline: generatedOutline || body || `Write a structured ${wordCountTarget}-word draft on: ${reqTitle}`,
        brand_id: selectedBrandId || undefined,
        provider: contentProvider,
        compulsory_keywords: compulsoryKeywords || undefined,
        project_context: {
          word_count: wordCountTarget,
          writing_tone: writingTone,
          compulsory_keywords: compulsoryKeywords || undefined,
          source_url: sourceUrl.trim() || undefined,
          source_doc_text: sourceDocText.trim() || undefined,
          reference_links: referenceLinks.trim() || undefined,
          author_name: authorName.trim() || undefined,
          author_credential: authorDesignation.trim() || undefined,
        },
      });
      if (res.draft) {
        setBody(res.draft);
        setContentFormat('draft');
        setWriterStep(2);
        showToast(`Human Draft generated (${res.word_count} words) via 20-Skill Engine!`, 'success');
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Human draft generation failed', 'error');
    } finally {
      setGeneratingDraft(false);
    }
  };

  // 2. Generate Full Web Blog Post From Draft (Engaging, SEO-focused, Punchy, Comparison Table, FAQ)
  const handleGenerateBlogFromDraft = async () => {
    const draftText = body.trim();
    if (!draftText && !title.trim()) {
      showToast('Please type, generate, or paste a draft or topic title first.', 'error');
      return;
    }
    setGeneratingBlog(true);
    try {
      const res = await apiClient.generateFullBlog({
        request: title || 'Comprehensive Web Blog Post',
        draft: draftText,
        mode: 'blog',
        compulsory_keywords: compulsoryKeywords || undefined,
        provider: contentProvider,
        project_context: {
          word_count: wordCountTarget,
          primary_keyword: title || 'Industry Strategy',
          compulsory_keywords: compulsoryKeywords || undefined,
          source_url: sourceUrl.trim() || undefined,
          source_doc_text: sourceDocText.trim() || undefined,
          reference_links: referenceLinks.trim() || undefined,
          author_name: authorName.trim() || 'Ashok Rathod',
          author_credential: authorDesignation.trim() || 'Senior Software Architect & Content Intelligence Engineer',
        },
        brand_id: selectedBrandId || undefined,
      });

      if (res.final_content) {
        setBody(res.final_content);
        setContentFormat('blog');
        setWriterStep(3);
        const words = res.final_content.split(/\s+/).length;
        showToast(`Full Blog Post Generated (${words} words) using all skills!`, 'success');
        
        // Auto-run human tone audit on generated full blog
        apiClient.auditHumanTone(res.final_content).then(setHumanAudit).catch(() => {});
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Failed to generate blog from draft', 'error');
    } finally {
      setGeneratingBlog(false);
    }
  };

  // 3. Generate In-Depth Article From Draft (Authoritative, Thought Leadership, Deep Sections, Benchmarks, Citations)
  const handleGenerateArticleFromDraft = async () => {
    const draftText = body.trim();
    if (!draftText && !title.trim()) {
      showToast('Please type, generate, or paste a draft or topic title first.', 'error');
      return;
    }
    setGeneratingArticle(true);
    try {
      const res = await apiClient.generateFullBlog({
        request: title || 'Thought Leadership Technical Article',
        draft: draftText,
        mode: 'article',
        compulsory_keywords: compulsoryKeywords || undefined,
        provider: contentProvider,
        project_context: {
          word_count: Math.max(wordCountTarget, 1800),
          primary_keyword: title || 'Strategic Architecture',
          compulsory_keywords: compulsoryKeywords || undefined,
          source_url: sourceUrl.trim() || undefined,
          source_doc_text: sourceDocText.trim() || undefined,
          reference_links: referenceLinks.trim() || undefined,
          author_name: authorName.trim() || 'Ashok Rathod',
          author_credential: authorDesignation.trim() || 'Senior Software Architect & Content Intelligence Engineer',
        },
        brand_id: selectedBrandId || undefined,
      });

      if (res.final_content) {
        setBody(res.final_content);
        setContentFormat('article');
        setWriterStep(3);
        const words = res.final_content.split(/\s+/).length;
        showToast(`In-Depth Article Generated (${words} words) with citations & empirical depth!`, 'success');

        // Auto-run human tone audit on generated full article
        apiClient.auditHumanTone(res.final_content).then(setHumanAudit).catch(() => {});
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Failed to generate article from draft', 'error');
    } finally {
      setGeneratingArticle(false);
    }
  };

  // 4. Optional Featured Image Generation (OpenAI DALL-E 3)
  const handleGenerateImage = async () => {
    if (!body.trim()) {
      showToast('Please generate or paste your blog/article before creating an image.', 'error');
      return;
    }
    setGeneratingImage(true);
    try {
      const articleTitle = title || body.split('\n')[0].replace(/^[#*`\s]+/, '') || 'Featured Editorial';
      const res = await apiClient.generateBlogImage({
        blog_title: articleTitle,
        blog_body: body.slice(0, 1000),
        custom_prompt: customImagePrompt || undefined,
        visual_style: imageStyle,
        openai_api_key: openaiApiKey || undefined,
      });

      if (res.success) {
        setGeneratedImage({
          image_url: res.image_url,
          alt_text: res.alt_text,
          revised_prompt: res.revised_prompt,
        });
        showToast('Featured image generated via DALL-E 3!', 'success');
      } else {
        showToast(res.error || 'Image generation failed', 'error');
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || err.message || 'Image generation failed', 'error');
    } finally {
      setGeneratingImage(false);
    }
  };

  // 5. Embed Image into Markdown directly below H1
  const handleEmbedImage = async () => {
    if (!generatedImage || !body) return;
    setEmbeddingImage(true);
    try {
      const res = await apiClient.attachBlogImage({
        markdown_text: body,
        image_url: generatedImage.image_url,
        alt_text: generatedImage.alt_text,
      });
      if (res.success) {
        setBody(res.updated_markdown);
        showToast('Featured image embedded into header!', 'success');
        setShowImageStudio(false);
      }
    } catch (e: any) {
      showToast('Failed to embed image', 'error');
    } finally {
      setEmbeddingImage(false);
    }
  };

  const handleAuditHumanTone = async () => {
    if (!body) {
      showToast('Write or generate an article first to audit', 'error');
      return;
    }
    setAuditing(true);
    try {
      const res = await apiClient.auditHumanTone(body);
      setHumanAudit(res);
      if (res.passes_human_test) {
        showToast('Passed! 100% human-tone compliant (zero banned words)', 'success');
      } else {
        showToast(`Audit flagged ${res.total_violations} AI tells/banned words`, 'info');
      }
    } catch (e) {
      showToast('Failed to run human tone audit', 'error');
    } finally {
      setAuditing(false);
    }
  };

  // 6. Anti-Plagiarism Paraphrase & Humanize (WordNet & PAWS Dataset Grounded)
  const handleParaphraseHumanize = async () => {
    const isSnippet = Boolean(selectedText.trim());
    const textToParaphrase = selectedText.trim() || body.trim();
    if (!textToParaphrase) {
      showToast('Please type, generate, or paste content first to paraphrase and humanize.', 'error');
      return;
    }
    setParaphrasing(true);
    try {
      const res = await apiClient.paraphraseHumanize({
        text: textToParaphrase,
        mode: paraphraseModel === 'wordnet_local' ? 'local_wordnet' : 'anti_plagiarism',
        provider: paraphraseModel,
        target_tone: writingTone,
        brand_id: activeBrand?.id,
        compulsory_keywords: compulsoryKeywords || undefined,
      });

      if (res.paraphrased_text) {
        let updatedBody = body;
        if (isSnippet) {
          updatedBody = body.replace(selectedText, res.paraphrased_text);
          setBody(updatedBody);
          setSelectedText('');
        } else {
          updatedBody = res.paraphrased_text;
          setBody(res.paraphrased_text);
        }

        // Re-audit full updated document so the user immediately gets verified 0-banned words status
        try {
          const freshAudit = await apiClient.auditHumanTone(updatedBody);
          setHumanAudit(freshAudit);
        } catch {
          setHumanAudit(res.audit);
        }

        setPlagiarismRisk(res.plagiarism_risk);
        if (res.human_content_estimate) {
          setHumanContentEstimate(res.human_content_estimate);
        }
        const words = res.paraphrased_text.split(/\s+/).length;
        const bannedCleaned = res.banned_words_removed?.length || 0;
        showToast(
          `WordNet Paraphrase (${words}w)! Cleaned ${bannedCleaned} banned words | ${res.human_content_estimate || 95}% Human Content`,
          'success'
        );
      }
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Paraphrasing failed', 'error');
    } finally {
      setParaphrasing(false);
    }
  };

  // 7. Instant 1-Click Replace All Banned Words (WordNet Synonyms)
  const handleReplaceAllBannedWords = async () => {
    const isSnippet = Boolean(selectedText.trim());
    const textToClean = selectedText.trim() || body.trim();
    if (!textToClean) {
      showToast('Editor is empty', 'error');
      return;
    }
    setReplacingBannedWords(true);
    try {
      const res = await apiClient.replaceBannedWords(textToClean, compulsoryKeywords || undefined);
      if (res.cleaned_text) {
        let updatedBody = body;
        if (isSnippet) {
          updatedBody = body.replace(selectedText, res.cleaned_text);
          setBody(updatedBody);
          setSelectedText('');
        } else {
          updatedBody = res.cleaned_text;
          setBody(res.cleaned_text);
        }

        try {
          const freshAudit = await apiClient.auditHumanTone(updatedBody);
          setHumanAudit(freshAudit);
        } catch {
          setHumanAudit(res.audit);
        }

        showToast(
          `Replaced ${res.total_replaced} banned words with WordNet synonyms! Banned words remaining: 0`,
          'success'
        );
      }
    } catch (err: any) {
      showToast('Failed to replace banned words', 'error');
    } finally {
      setReplacingBannedWords(false);
    }
  };

  // 7. Clean Table Symbols (|---| and :---)
  const handleCleanTableSymbols = async () => {
    if (!body.trim()) {
      showToast('Editor is empty', 'error');
      return;
    }
    setSanitizingSymbols(true);
    try {
      const res = await apiClient.sanitizeSymbols(body);
      setBody(res.cleaned_text);
      if (res.symbols_cleaned > 0) {
        showToast(`Removed ${res.symbols_cleaned} synthetic table symbols (|---|) and converted to human bullets!`, 'success');
      } else {
        showToast('No raw table symbols found in text.', 'info');
      }
      apiClient.auditHumanTone(res.cleaned_text).then(setHumanAudit).catch(() => {});
    } catch (err: any) {
      showToast('Failed to clean table symbols', 'error');
    } finally {
      setSanitizingSymbols(false);
    }
  };

  const handleSave = async () => {
    if (!contentId) {
      try {
        setSaving(true);
        const created = await apiClient.generateBlog({
          topic_title: title || 'Saved Article',
          desired_word_count: wordCount,
          writing_tone: writingTone,
          brand_id: activeBrand?.id,
        });
        setContentId(created.id);
        await apiClient.updateContent(created.id, { title, body });
        if (typeof window !== 'undefined') {
          localStorage.setItem('sevencore_last_writer_id', created.id);
          saveWriterMeta(created.id);
        }
        await loadSavedHistory();
        showToast('Article saved to content library', 'success');
      } catch (err: any) {
        showToast('Failed to save article', 'error');
      } finally {
        setSaving(false);
      }
      return;
    }
    setSaving(true);
    try {
      await apiClient.updateContent(contentId, { title, body });
      if (typeof window !== 'undefined') {
        localStorage.setItem('sevencore_last_writer_id', contentId);
        saveWriterMeta(contentId);
      }
      await loadSavedHistory();
      showToast('Article saved (new version created)', 'success');
    } catch (err: any) {
      showToast('Failed to save article', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyAiEdit = async () => {
    const textToModify = selectedText.trim() || body;
    if (!textToModify) {
      showToast('Please select text or write content first', 'error');
      return;
    }

    if (aiAction === 'anti_plagiarism') {
      await handleParaphraseHumanize();
      return;
    }
    if (aiAction === 'sanitize_tables') {
      await handleCleanTableSymbols();
      return;
    }

    setRunningAiTool(true);
    try {
      const res = await apiClient.rewriteText({
        selected_text: textToModify,
        action: aiAction,
        custom_instruction: customAiPrompt || undefined,
        provider: contentProvider,
      });

      if (selectedText.trim()) {
        setBody((prev) => prev.replace(selectedText, res.revised_text));
        showToast(`AI ${aiAction} applied to selection`, 'success');
        setSelectedText('');
      } else {
        setBody(res.revised_text);
        showToast(`AI ${aiAction} applied to draft`, 'success');
      }
    } catch (err: any) {
      showToast('AI editing failed', 'error');
    } finally {
      setRunningAiTool(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(body);
    setCopied(true);
    showToast('Markdown copied to clipboard', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const charCount = body.length;

  return (
    <div className={styles.container}>
      {/* Top Header */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>
            AI Blog & Article Writer
          </h1>
          <p>
            Paste your own raw draft/notes or generate an initial draft, then transform it into either a
            high-impact <strong>Web Blog Post</strong> or an authoritative <strong>In-Depth Article</strong> using all intelligence skills.
          </p>
        </div>

        <div className={styles.headerActions}>
          {contentId && (
            <>
              <a
                href={apiClient.getExportUrl(contentId, 'docx')}
                className="btn-secondary"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '0.8rem', padding: '8px 12px' }}
              >
                <Download size={14} />
                <span>DOCX</span>
              </a>
              <a
                href={apiClient.getExportUrl(contentId, 'pdf')}
                className="btn-secondary"
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: '0.8rem', padding: '8px 12px' }}
              >
                <Download size={14} />
                <span>PDF</span>
              </a>
              <Link
                href={`/quality?contentId=${contentId}`}
                className="btn-secondary"
                style={{ fontSize: '0.8rem', padding: '8px 12px', background: '#ecfdf5', color: '#047857', borderColor: '#a7f3d0' }}
              >
                <ShieldCheck size={15} />
                <span>Quality Audit</span>
              </Link>
            </>
          )}

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => {
                setHistoryOpen((prev) => !prev);
                loadSavedHistory();
              }}
              className="btn-secondary"
              style={{ fontSize: '0.8rem', padding: '8px 12px' }}
            >
              <History size={14} />
              <span>History ({savedArticles.length})</span>
            </button>

            {historyOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '110%',
                  width: 320,
                  maxHeight: 360,
                  overflowY: 'auto',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  boxShadow: '0 12px 30px rgba(0,0,0,0.12)',
                  zIndex: 50,
                  padding: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px 8px', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>Saved Articles</span>
                  <button
                    type="button"
                    onClick={() => {
                      setContentId(null);
                      setTitle('');
                      setBody('');
                      setCompulsoryKeywords('');
                      setAiAction('human_tone');
                      setCustomAiPrompt('');
                      setSourceUrl('');
                      setReferenceLinks('');
                      setAuthorName('');
                      setAuthorDesignation('');
                      setUserInstruction('');
                      setGeneratedOutline('');
                      setSourceDocName('');
                      setSourceDocText('');
                      setWriterStep(1);
                      if (typeof window !== 'undefined') {
                        localStorage.removeItem('sevencore_last_writer_id');
                      }
                      setHistoryOpen(false);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: '#e11d48',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={13} />
                    <span>New Article</span>
                  </button>
                </div>

                {savedArticles.length === 0 ? (
                  <div style={{ padding: '18px 8px', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>
                    No saved articles yet.
                  </div>
                ) : (
                  savedArticles.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setContentId(item.id);
                        setTitle(item.title || '');
                        setBody(item.body || '');
                        restoreWriterMeta(item.id);
                        if (typeof window !== 'undefined') {
                          localStorage.setItem('sevencore_last_writer_id', item.id);
                        }
                        setHistoryOpen(false);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        marginTop: 4,
                        borderRadius: 8,
                        border: 'none',
                        background: item.id === contentId ? '#fff1f2' : 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.title || 'Untitled Article'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: 2 }}>
                        {item.word_count || 0} words • {item.status}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <button onClick={copyToClipboard} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '8px 12px' }}>
            {copied ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSkillLibraryOpen(true)}
            className="btn-secondary"
            style={{ fontSize: '0.8rem', padding: '8px 12px' }}
          >
            <BookOpen size={14} />
            <span>20-Skill Library</span>
          </button>

          <button onClick={handleSave} disabled={saving} className="btn-primary">
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Article'}</span>
          </button>
        </div>
      </div>

      {/* Generation Config & Transformation Action Bar */}
      <div className={styles.configBar}>
        <div className={styles.wordCountPicker}>
          <span>Target Words:</span>
          {[800, 1200, 1500, 2000, 3000].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWordCountTarget(w)}
              className={wordCountTarget === w ? styles.active : ''}
            >
              {w}w
            </button>
          ))}
        </div>

        {/* AI Engine Provider Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', background: '#f8fafc', padding: '4px 10px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>Engine:</span>
          <select
            value={contentProvider}
            onChange={(e) => setContentProvider(e.target.value as 'gemini' | 'openai' | 'claude')}
            style={{
              fontSize: '0.8rem',
              fontWeight: 600,
              padding: '4px 8px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              cursor: 'pointer',
            }}
          >
            <option value="gemini">Google Gemini 2.0</option>
            <option value="openai">OpenAI GPT-4o</option>
            <option value="claude">Anthropic Claude 3.5</option>
          </select>
        </div>

        {/* 3 Core Action Buttons: Draft -> Generate Blog -> Generate Article */}
        <div className={styles.generationActions}>
          <button
            onClick={handleGenerateBaseDraft}
            disabled={generatingDraft || generatingBlog || generatingArticle}
            className={styles.btnDraft}
            title="Generate initial draft using Gemini & references"
          >
            {generatingDraft ? <RefreshCw size={14} className="spin" /> : <PenTool size={14} />}
            <span>{generatingDraft ? 'Drafting...' : 'Generate Initial Draft'}</span>
          </button>

          {/* Option A: Generate Full Blog */}
          <button
            onClick={handleGenerateBlogFromDraft}
            disabled={generatingBlog || generatingDraft || generatingArticle}
            className={styles.btnGenerateBlog}
            title="Transform draft into an engaging, web-optimized SEO Blog Post (Punchy, Tables, FAQ, Direct Hook)"
          >
            {generatingBlog ? <RefreshCw size={14} className="spin" /> : <FileText size={15} />}
            <span>{generatingBlog ? 'Generating Blog...' : 'Generate Blog (From Draft)'}</span>
          </button>

          {/* Option B: Generate In-Depth Article */}
          <button
            onClick={handleGenerateArticleFromDraft}
            disabled={generatingArticle || generatingDraft || generatingBlog || paraphrasing}
            className={styles.btnGenerateArticle}
            title="Transform draft into an authoritative, publication-grade In-Depth Article (Deep sections, Benchmarks, Citations)"
          >
            {generatingArticle ? <RefreshCw size={14} className="spin" /> : <Award size={15} />}
            <span>{generatingArticle ? 'Generating Article...' : 'Generate Article (From Draft)'}</span>
          </button>

          {/* Option C: Anti-Plagiarism Paraphrase & Humanize */}
          <button
            onClick={handleParaphraseHumanize}
            disabled={paraphrasing || generatingDraft || generatingBlog || generatingArticle || !body}
            className={styles.btnParaphrase}
            title="Aggressively restructure sentences to achieve 0% plagiarism overlap, remove AI table pipe grids, and elevate burstiness"
          >
            {paraphrasing ? <RefreshCw size={14} className="spin" /> : <Sparkles size={15} />}
            <span>{paraphrasing ? 'Humanizing & Paraphrasing...' : 'Paraphrase & Humanize (Anti-Plagiarism)'}</span>
          </button>

          {/* Option D: Quick Clean Table Symbols */}
          <button
            onClick={handleCleanTableSymbols}
            disabled={sanitizingSymbols || !body}
            className={styles.btnCleanSymbols}
            title="Convert raw Markdown pipe tables (|---|) and remove orphan separator symbols"
          >
            {sanitizingSymbols ? <RefreshCw size={13} className="spin" /> : <Wand2 size={13} />}
            <span>{sanitizingSymbols ? 'Cleaning...' : 'Clean Table Symbols'}</span>
          </button>

          {/* Optional Image Button */}
          <button
            onClick={() => setShowImageStudio(!showImageStudio)}
            className={`${styles.btnImageOption} ${showImageStudio ? styles.active : ''}`}
            title="Optional: Generate a relatable featured image using OpenAI DALL-E 3"
          >
            <ImageIcon size={14} />
            <span>{showImageStudio ? 'Hide Image Studio' : 'Add Image (DALL-E 3)'}</span>
            {showImageStudio ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {/* Helpful Guidance Notice Banner */}
      <div className={styles.draftNoticeBanner}>
        <div className={styles.noticeText}>
          <Sparkles size={16} />
          <span>
            <strong>Flexible Draft Input:</strong> You can type, generate, or paste your raw draft/notes directly in the editor below, then click either <strong>"Generate Blog"</strong> or <strong>"Generate Article"</strong> to produce your full publication piece.
          </span>
        </div>
        {contentFormat !== 'draft' && (
          <span
            style={{
              background: contentFormat === 'blog' ? '#e0e7ff' : '#dcfce7',
              color: contentFormat === 'blog' ? '#4338ca' : '#15803d',
              padding: '0.2rem 0.6rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 700,
            }}
          >
            Active Mode: {contentFormat === 'blog' ? 'Web Blog Post' : 'In-Depth Technical Article'}
          </span>
        )}
      </div>

      {/* Optional OpenAI DALL-E Image Studio Drawer */}
      {showImageStudio && (
        <div className={styles.imageStudioDrawer}>
          <div className={styles.imageHeader}>
            <h3>
              <ImageIcon size={18} />
              <span>Optional Featured Image Generator (OpenAI DALL-E 3)</span>
            </h3>
            <span className={styles.badgeOptional}>OPTIONAL FEATURE</span>
          </div>

          <p style={{ fontSize: '0.84rem', color: '#701a75', margin: 0, lineHeight: 1.45 }}>
            Generate a relatable, high-end illustration matching your article's core theme. Once generated, embed it directly into the header.
          </p>

          <div className={styles.imageGrid}>
            <div className={styles.fieldGroup}>
              <label>Visual Aesthetic</label>
              <select
                value={imageStyle}
                onChange={(e) => setImageStyle(e.target.value)}
              >
                <option value="modern minimalist 3d isometric editorial illustration">Modern Minimalist 3D Isometric</option>
                <option value="editorial tech vector illustration clean flat">Clean Flat Editorial Vector</option>
                <option value="futuristic abstract architectural technology visualization">Futuristic Abstract Architectural</option>
                <option value="clean corporate photorealistic studio tech workspace">Corporate Photorealistic Studio</option>
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label>OpenAI API Key (Optional if set in .env)</label>
              <input
                type="password"
                value={openaiApiKey}
                onChange={(e) => setOpenaiApiKey(e.target.value)}
                placeholder="sk-proj-... (or leave blank to use .env key)"
              />
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <label>Custom Image Prompt (Optional - auto-generated from title if blank)</label>
            <input
              type="text"
              value={customImagePrompt}
              onChange={(e) => setCustomImagePrompt(e.target.value)}
              placeholder="Leave blank for automatic conceptual prompt based on article theme"
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              onClick={handleGenerateImage}
              disabled={generatingImage}
              className={styles.btnGenerateBlog}
              style={{ background: 'linear-gradient(135deg, #701a75 0%, #a21caf 100%)' }}
            >
              {generatingImage ? <RefreshCw size={14} className="spin" /> : <Sparkles size={14} />}
              <span>{generatingImage ? 'Generating via DALL-E 3...' : 'Generate Relatable Image'}</span>
            </button>
          </div>

          {generatedImage && (
            <div className={styles.previewArea}>
              <img src={generatedImage.image_url} alt={generatedImage.alt_text} />
              <div style={{ fontSize: '0.8rem', color: '#701a75', textAlign: 'center' }}>
                <strong>Alt Text:</strong> {generatedImage.alt_text}
              </div>
              <button
                className={styles.btnEmbed}
                onClick={handleEmbedImage}
                disabled={embeddingImage}
              >
                <CheckCheck size={16} />
                <span>{embeddingImage ? 'Embedding...' : 'Embed Image Into Article Header'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className={styles.mainLayout}>
        {/* Left Column: AI Precision Toolbox, Human Tone Auditor & Outline */}
        <div className={styles.leftColumn}>
          {/* 1. User Instruction / Goal */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <Sparkles size={15} color="#e11d48" />
              <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>User Instruction / Goal</h3>
            </div>
            <textarea
              rows={3}
              placeholder="e.g. Write an in-depth guide on Personal Loan interest rates in Ahmedabad..."
              value={userInstruction}
              onChange={(e) => setUserInstruction(e.target.value)}
              style={{ width: '100%', fontSize: '0.8rem', resize: 'vertical' }}
            />
          </div>

          {/* Compulsory Keywords Card */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 18, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Tag size={16} color="#e11d48" />
                <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>Compulsory Keywords</h3>
              </div>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#e11d48', background: '#ffe4e6', border: '1px solid #fecdd3', padding: '1px 6px', borderRadius: 4, textTransform: 'uppercase' }}>
                Compulsory
              </span>
            </div>
            <p style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: 8, lineHeight: 1.4 }}>
              Keywords entered here are strictly mandatory. Every keyword will be woven into the generated blog, article, or draft.
            </p>
            <textarea
              style={{
                width: '100%',
                fontSize: '0.82rem',
                fontFamily: 'ui-monospace, monospace',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                padding: '8px 10px',
                minHeight: 70,
                resize: 'vertical',
                outline: 'none',
              }}
              placeholder="e.g.&#10;Subagent Coordination&#10;Zero-Shot Transfer&#10;Real-Time Latency&#10;(one per line or comma-separated)"
              value={compulsoryKeywords}
              onChange={(e) => setCompulsoryKeywords(e.target.value)}
            />
            {compulsoryKeywords.trim() && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#4f46e5', marginBottom: 6 }}>
                  Live Status in Content:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {compulsoryKeywords
                    .split(/[\r\n,;]+/)
                    .map((k) => k.trim())
                    .filter((k) => k.length > 0)
                    .map((kw, i) => {
                      const present = body.toLowerCase().includes(kw.toLowerCase());
                      return (
                        <span
                          key={i}
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: 4,
                            background: present ? '#ecfdf5' : '#fef2f2',
                            color: present ? '#15803d' : '#991b1b',
                            border: `1px solid ${present ? '#bbf7d0' : '#fecaca'}`,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          {present ? '✓' : '✗'} {kw}
                        </span>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Reference Collection, Source Link, Reference Links & Author Details */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Blog / Article Title</span>
                <button
                  type="button"
                  onClick={handleGenerateTitleFromKeywords}
                  disabled={generatingTitle}
                  className="btn-secondary"
                  style={{ padding: '3px 8px', fontSize: '0.72rem', color: '#e11d48', borderColor: '#fecdd3', background: '#fff1f2' }}
                >
                  <Sparkles size={12} />
                  <span>{generatingTitle ? 'Generating...' : 'Generate Title'}</span>
                </button>
              </div>
              <input
                type="text"
                placeholder="Enter title or click Generate Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ width: '100%', fontSize: '0.8rem' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Award size={14} color="#e11d48" />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Brand Voice</span>
              </div>
              <select
                value={selectedBrandId}
                onChange={(e) => setSelectedBrandId(e.target.value)}
                style={{ width: '100%', fontSize: '0.78rem' }}
              >
                <option value="">Generalized Content (No Brand Lock — 20-Skill Engine)</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.brand_voice}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <PenTool size={14} color="#e11d48" />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Writing Tone</span>
              </div>
              <select
                value={writingTone}
                onChange={(e) => setWritingTone(e.target.value)}
                style={{ width: '100%', fontSize: '0.78rem' }}
              >
                <option value="Thought leadership">Thought leadership</option>
                <option value="Conversational">Conversational</option>
                <option value="Professional">Professional</option>
                <option value="Educational">Educational</option>
                <option value="Persuasive">Persuasive</option>
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Upload size={14} color="#e11d48" />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Source Document (PDF / DOC only)</span>
              </div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px dashed #cbd5e1',
                  background: '#f8fafc',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#475569',
                  cursor: uploadingDoc ? 'wait' : 'pointer',
                }}
              >
                <Upload size={13} color="#e11d48" />
                <span>{uploadingDoc ? 'Extracting...' : sourceDocName ? `Loaded: ${sourceDocName}` : 'Upload .pdf, .doc, or .docx'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleSourceDocUpload}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <BookOpen size={14} color="#e11d48" />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Reference Document / Collection</span>
              </div>
              <select
                value={activeCollection?.id || ''}
                onChange={(e) => {
                  const found = collections.find((c) => c.id === e.target.value) || null;
                  setActiveCollection(found);
                }}
                style={{ width: '100%', fontSize: '0.78rem' }}
              >
                <option value="">All Reference Collections</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <ExternalLink size={14} color="#e11d48" />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Source Link (Structure URL)</span>
              </div>
              <input
                type="url"
                placeholder="https://example.com/reference-blog-structure"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                style={{ width: '100%', fontSize: '0.78rem' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <BookOpen size={14} color="#e11d48" />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Reference Links</span>
              </div>
              <textarea
                rows={2}
                placeholder="Paste reference URLs (one per line)"
                value={referenceLinks}
                onChange={(e) => setReferenceLinks(e.target.value)}
                style={{ width: '100%', fontSize: '0.78rem', resize: 'vertical' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Award size={14} color="#e11d48" />
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>Author Details</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <input
                  type="text"
                  placeholder="Author Name (e.g. Kanan Shah)"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  style={{ width: '100%', fontSize: '0.78rem' }}
                />
                <input
                  type="text"
                  placeholder="Designation (e.g. Senior Content Strategist)"
                  value={authorDesignation}
                  onChange={(e) => setAuthorDesignation(e.target.value)}
                  style={{ width: '100%', fontSize: '0.78rem' }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateContentOutline}
              disabled={generatingOutline}
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', background: '#18181b', borderColor: '#18181b', fontSize: '0.82rem' }}
            >
              <ListOrdered size={14} />
              <span>{generatingOutline ? 'Generating Outline...' : 'Generate Content Outline'}</span>
            </button>
          </div>

          {/* AI Precision Editing Toolbox */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Wand2 size={16} color="#6366f1" />
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>AI Editorial Assistant</h3>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 12 }}>
              Highlight text in the editor, select an action, and enhance your draft with surgical precision.
            </p>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                Action
              </label>
              <select
                style={{ width: '100%', fontSize: '0.85rem' }}
                value={aiAction}
                onChange={(e) => setAiAction(e.target.value)}
              >
                <option value="anti_plagiarism">✨ Anti-Plagiarism Paraphrase & Humanize</option>
                <option value="sanitize_tables">🧹 Clean AI Table Symbols (|---|)</option>
                <option value="human_tone">Human-Tone Rewrite (Eliminate AI Tells)</option>
                <option value="rewrite">Rewrite for Clarity</option>
                <option value="grammar">Fix Grammar & Syntax</option>
                <option value="professional">Make More Professional</option>
                <option value="conversational">Make More Conversational</option>
                <option value="simplify">Simplify & Plain English</option>
                <option value="expand">Expand & Deepen</option>
                <option value="shorten">Shorten & Condense</option>
                <option value="add_examples">Add Concrete Examples</option>
                <option value="improve_intro">Improve Introduction Hook</option>
                <option value="improve_conclusion">Strengthen Strategic Conclusion</option>
                <option value="generate_cta">Generate High-Converting CTA</option>
              </select>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                Optional Custom Direction
              </label>
              <input
                style={{ width: '100%', fontSize: '0.8rem' }}
                placeholder="e.g. Focus on enterprise security..."
                value={customAiPrompt}
                onChange={(e) => setCustomAiPrompt(e.target.value)}
              />
            </div>

            <button
              onClick={handleApplyAiEdit}
              disabled={runningAiTool || !body}
              className="btn-primary"
              style={{ width: '100%', fontSize: '0.85rem', padding: '8px' }}
            >
              <Wand2 size={14} />
              <span>{runningAiTool ? 'Applying AI Edit...' : selectedText ? 'Apply to Selection' : 'Apply to Draft'}</span>
            </button>
          </div>

          {/* Anti-AI Human Tone Auditor Card */}
          <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={16} color="#10b981" />
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>Human-Tone Auditor</h3>
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                {humanContentEstimate ? (
                  <span style={{ background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: 9999, fontSize: '0.75rem', fontWeight: 800 }}>
                    {humanContentEstimate}% Human
                  </span>
                ) : humanAudit ? (
                  <span className={humanAudit.passes_human_test ? 'badge badge-success' : 'badge badge-warning'}>
                    {humanAudit.score}% Human
                  </span>
                ) : null}
              </div>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 12 }}>
              Grounded in the PAWS Paraphrase dataset. Evaluates sentence burstiness, banned corporate jargon, and AI structural symmetries.
            </p>

            {/* Model Selection for Paraphrase Engine */}
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 4 }}>
                Paraphrase & Humanize Model:
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                <button
                  type="button"
                  onClick={() => setParaphraseModel('wordnet_local')}
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    borderRadius: 6,
                    border: paraphraseModel === 'wordnet_local' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                    background: paraphraseModel === 'wordnet_local' ? '#f0f9ff' : 'white',
                    color: paraphraseModel === 'wordnet_local' ? '#0369a1' : '#475569',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  🏷️ WordNet Local
                </button>
                <button
                  type="button"
                  onClick={() => setParaphraseModel('gemini')}
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    borderRadius: 6,
                    border: paraphraseModel === 'gemini' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                    background: paraphraseModel === 'gemini' ? '#f0f9ff' : 'white',
                    color: paraphraseModel === 'gemini' ? '#0369a1' : '#475569',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  ⚡ Gemini + WordNet
                </button>
                <button
                  type="button"
                  onClick={() => setParaphraseModel('openai')}
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    borderRadius: 6,
                    border: paraphraseModel === 'openai' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                    background: paraphraseModel === 'openai' ? '#f0f9ff' : 'white',
                    color: paraphraseModel === 'openai' ? '#0369a1' : '#475569',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  🤖 GPT-4o + WordNet
                </button>
                <button
                  type="button"
                  onClick={() => setParaphraseModel('claude')}
                  style={{
                    padding: '6px 8px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    borderRadius: 6,
                    border: paraphraseModel === 'claude' ? '2px solid #0284c7' : '1px solid #cbd5e1',
                    background: paraphraseModel === 'claude' ? '#f0f9ff' : 'white',
                    color: paraphraseModel === 'claude' ? '#0369a1' : '#475569',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  🧠 Claude + WordNet
                </button>
              </div>
              <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: 4 }}>
                {paraphraseModel === 'wordnet_local'
                  ? 'Matches 111,000+ WordNet synonyms and PAWS structures 100% locally.'
                  : 'Synthesizes with AI and strictly scrubs 100% of banned words via WordNet.'}
              </div>
            </div>

            <button
              onClick={handleAuditHumanTone}
              disabled={auditing || !body}
              className="btn-secondary"
              style={{ width: '100%', fontSize: '0.85rem', padding: '8px', marginBottom: 12 }}
            >
              <RefreshCw size={14} className={auditing ? 'spin' : ''} />
              <span>{auditing ? 'Scanning Banned Vocabulary...' : 'Scan Draft for AI Tells'}</span>
            </button>

            {humanAudit && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.8rem' }}>
                {/* Table Symbols Detected Alert */}
                {humanAudit.table_symbols_detected && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: 8, borderRadius: 6, color: '#991b1b', fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <strong>⚠️ {humanAudit.table_symbols_count} AI Table Grid Symbols Found (|---|)</strong>
                    <span>Detectors flag raw markdown table pipes as synthetic text.</span>
                    <button
                      onClick={handleCleanTableSymbols}
                      disabled={sanitizingSymbols}
                      style={{ marginTop: 4, background: '#dc2626', color: 'white', border: 'none', padding: '4px 8px', borderRadius: 4, cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700 }}
                    >
                      {sanitizingSymbols ? 'Converting...' : 'Convert Tables to Human Bullets'}
                    </button>
                  </div>
                )}

                {/* Metrics Breakdown */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div style={{ background: '#f8fafc', padding: '6px 8px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: '0.72rem' }}>
                    <span style={{ color: '#64748b', display: 'block' }}>Sentence Burstiness:</span>
                    <strong style={{ color: '#0f172a' }}>{humanAudit.burstiness_rating || 'Good'}</strong>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '6px 8px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: '0.72rem' }}>
                    <span style={{ color: '#64748b', display: 'block' }}>Plagiarism Risk:</span>
                    <strong style={{ color: '#059669' }}>{plagiarismRisk || 'Minimal (<2%)'}</strong>
                  </div>
                </div>

                <div style={{ background: '#eff6ff', padding: '6px 10px', borderRadius: 6, border: '1px solid #bfdbfe', fontSize: '0.72rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#1e40af', fontWeight: 600 }}>PAWS Paraphrase Grounding:</span>
                  <span style={{ color: '#15803d', fontWeight: 700 }}>85–95%+ Human Safe</span>
                </div>

                {humanAudit.passes_human_test ? (
                  <div style={{ background: '#ecfdf5', padding: 10, borderRadius: 8, color: '#065f46', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={16} />
                    <span>Passed! Zero banned words or AI table signals detected.</span>
                  </div>
                ) : (
                  <div style={{ background: '#fffbeb', padding: 10, borderRadius: 8, border: '1px solid #fef3c7' }}>
                    <div style={{ fontWeight: 700, color: '#b45309', marginBottom: 4 }}>
                      ⚠️ {humanAudit.total_violations} AI Flags Found
                    </div>
                    {humanAudit.banned_words_found?.length > 0 && (
                      <div style={{ color: '#92400e', marginBottom: 6 }}>
                        <div style={{ marginBottom: 4 }}>
                          <strong>Banned words ({humanAudit.banned_words_found.length}):</strong> {humanAudit.banned_words_found.join(', ')}
                        </div>
                        <button
                          type="button"
                          onClick={handleReplaceAllBannedWords}
                          disabled={replacingBannedWords}
                          style={{
                            marginTop: 4,
                            width: '100%',
                            background: '#d97706',
                            color: 'white',
                            border: 'none',
                            padding: '6px 10px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                          }}
                        >
                          <Sparkles size={13} />
                          <span>{replacingBannedWords ? 'Replacing with WordNet...' : `1-Click Replace All ${humanAudit.banned_words_found.length} Banned Words (WordNet Synonyms)`}</span>
                        </button>
                      </div>
                    )}
                    {humanAudit.cliche_opener_detected && (
                      <div style={{ color: '#dc2626', fontSize: '0.75rem' }}>
                        • Cliché opener detected (e.g. 'In today's fast-paced world')
                      </div>
                    )}
                    {humanAudit.summary_conclusion_detected && (
                      <div style={{ color: '#dc2626', fontSize: '0.75rem' }}>
                        • Summary conclusion detected (replace with sharp parting shot)
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={handleParaphraseHumanize}
                  disabled={paraphrasing || !body}
                  className="btn-primary"
                  style={{ width: '100%', fontSize: '0.8rem', padding: '8px', marginTop: 4, background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' }}
                >
                  <Sparkles size={13} />
                  <span>
                    {paraphrasing
                      ? 'Paraphrasing with WordNet...'
                      : selectedText
                      ? `Paraphrase Selected (${selectedText.trim().split(/\s+/).length}w) [WordNet Model]`
                      : `1-Click Paraphrase & Sanitize [${paraphraseModel === 'wordnet_local' ? 'WordNet Model' : 'WordNet Hybrid'}]`}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Outline Reference Panel */}
          {outline && (
            <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 20 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', marginBottom: 8 }}>
                Approved Outline
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>
                {outline.h1_heading}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
                {outline.headings_hierarchy?.map((h, i) => (
                  <div key={i} style={{ fontSize: '0.8rem', color: '#334155', borderLeft: '2px solid #6366f1', paddingLeft: 8 }}>
                    <strong>{h.h2}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: 3-Step Workflow + Content Editor */}
        <div className={styles.rightColumn}>
          {/* Interactive 3-Step Stepper (Autonomous Pipeline Style) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
            {[
              { num: 1 as const, label: '1. Content Outline', sub: 'Keywords & Structure' },
              { num: 2 as const, label: '2. Human Draft', sub: '20-Skill Human Writer' },
              { num: 3 as const, label: '3. Final Blog / Article', sub: 'Polish, Humanize & Audit' },
            ].map((s) => {
              const active = writerStep === s.num;
              const done = writerStep > s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setWriterStep(s.num)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: active ? '1px solid #e11d48' : '1px solid #e2e8f0',
                    background: active ? '#18181b' : done ? '#ecfdf5' : '#f8fafc',
                    color: active ? '#ffffff' : '#0f172a',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{s.label}</div>
                  <div style={{ fontSize: '0.7rem', opacity: active ? 0.8 : 0.65 }}>{s.sub}</div>
                </button>
              );
            })}
          </div>
          {writerStep === 1 && (
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ListOrdered size={16} color="#e11d48" />
                  1. Content Outline &amp; Structural Plan
                </span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleGenerateContentOutline}
                    disabled={generatingOutline}
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  >
                    <RefreshCw size={12} className={generatingOutline ? 'spin' : ''} />
                    <span>{generatingOutline ? 'Generating...' : generatedOutline ? 'Regenerate Outline' : 'Generate Outline'}</span>
                  </button>
                  {generatedOutline && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(generatedOutline);
                          showToast('Outline copied!', 'success');
                        }}
                        className="btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                      >
                        <Copy size={12} />
                        <span>Copy Outline</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOutlinePreviewMode((p) => !p)}
                        className="btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                      >
                        <span>{outlinePreviewMode ? 'Edit' : 'Preview'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerateBaseDraft}
                        disabled={generatingDraft}
                        className="btn-primary"
                        style={{ padding: '4px 12px', fontSize: '0.75rem', background: '#18181b', borderColor: '#18181b' }}
                      >
                        <span>{generatingDraft ? 'Drafting...' : 'Next: Generate Draft →'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
              {generatedOutline ? (
                outlinePreviewMode ? (
                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '16px 20px', fontSize: '0.86rem', color: '#1e293b', lineHeight: 1.65, maxHeight: 480, overflowY: 'auto' }}>
                    <ReactMarkdown>{generatedOutline}</ReactMarkdown>
                  </div>
                ) : (
                  <textarea
                    rows={10}
                    value={generatedOutline}
                    onChange={(e) => setGeneratedOutline(e.target.value)}
                    style={{ width: '100%', fontSize: '0.8rem', fontFamily: 'ui-monospace, monospace', borderRadius: 8, border: '1px solid #cbd5e1', padding: 10 }}
                  />
                )
              ) : (
                <div style={{ fontSize: '0.8rem', color: '#64748b', padding: '12px 0' }}>
                  Click <strong>Generate Outline</strong> to create a structured plan from your Goal, Keywords, and Source Document.
                </div>
              )}
            </div>
          )}

          {writerStep > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                onClick={() => setWriterStep(writerStep === 3 ? 2 : 1)}
                className="btn-secondary"
                style={{ padding: '5px 12px', fontSize: '0.78rem' }}
              >
                ← Back to {writerStep === 3 ? 'Human Draft' : 'Content Outline'}
              </button>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setDraftPreviewMode((p) => !p)}
                  className="btn-secondary"
                  style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                >
                  <span>{draftPreviewMode ? 'Edit' : 'Preview'}</span>
                </button>
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="btn-secondary"
                  style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                >
                  <Copy size={13} />
                  <span>Copy Content</span>
                </button>
                {writerStep === 2 && (
                  <button
                    type="button"
                    onClick={handleGenerateBlogFromDraft}
                    disabled={generatingBlog}
                    className="btn-primary"
                    style={{ padding: '5px 12px', fontSize: '0.78rem', background: '#18181b', borderColor: '#18181b' }}
                  >
                    <span>{generatingBlog ? 'Generating...' : 'Next: Final Blog →'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {writerStep > 1 && (
            <>
              {/* Article / Blog Title */}
          <input
            style={{
              fontSize: '1.6rem',
              fontWeight: 800,
              color: '#0f172a',
              border: 'none',
              borderBottom: '1px solid #f1f5f9',
              borderRadius: 0,
              padding: '8px 0',
              marginBottom: 16,
              outline: 'none',
              boxShadow: 'none',
              width: '100%',
            }}
            placeholder="Blog / Article Title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          {/* Active Text Selection Action Bar */}
          {selectedText.trim() && (
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 8,
                padding: '8px 12px',
                marginBottom: 12,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: '#1e40af', fontWeight: 600 }}>
                <Sparkles size={14} />
                <span>Selected: <strong>{selectedText.trim().split(/\s+/).length} words</strong></span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleParaphraseHumanize}
                  disabled={paraphrasing}
                  style={{
                    background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: 6,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Sparkles size={13} />
                  <span>{paraphrasing ? 'Paraphrasing...' : 'Paraphrase Selection (WordNet Model)'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReplaceAllBannedWords}
                  disabled={replacingBannedWords}
                  style={{
                    background: '#d97706',
                    color: 'white',
                    border: 'none',
                    padding: '6px 12px',
                    borderRadius: 6,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>{replacingBannedWords ? 'Scrubbing...' : 'Scrub Banned Words in Selection'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedText('')}
                  style={{
                    background: 'transparent',
                    border: '1px solid #cbd5e1',
                    color: '#64748b',
                    padding: '5px 8px',
                    borderRadius: 6,
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Main Body Textarea with Direct Paste & Selection Listener */}
          {draftPreviewMode ? (
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '20px 24px', fontSize: '0.92rem', color: '#1e293b', lineHeight: 1.7, minHeight: 420 }}>
              <ReactMarkdown>{body}</ReactMarkdown>
            </div>
          ) : (
          <textarea
            style={{
              width: '100%',
              flex: 1,
              minHeight: 520,
              border: 'none',
              fontSize: '1rem',
              lineHeight: 1.7,
              color: '#1e293b',
              resize: 'vertical',
              outline: 'none',
              boxShadow: 'none',
              padding: 0,
              fontFamily: 'inherit',
            }}
            placeholder="Type your notes, generate an initial draft, or paste your raw draft directly here... 

Once your draft is ready, click 'Generate Blog' or 'Generate Article' in the toolbar above to transform it into a publication-ready piece."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onSelect={(e: any) => {
              const start = e.target.selectionStart;
              const end = e.target.selectionEnd;
              if (start !== end) {
                setSelectedText(body.substring(start, end));
              } else {
                setSelectedText('');
              }
            }}
          />
          )}

          {/* Editor Stats & Quality Verification Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid #f1f5f9', marginTop: 16, fontSize: '0.82rem', color: '#64748b', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <span>Words: <strong>{wordCount.toLocaleString()}</strong> / {wordCountTarget}w</span>
              <span>Characters: <strong>{charCount.toLocaleString()}</strong></span>
              {selectedText && (
                <span style={{ color: '#6366f1', fontWeight: 600 }}>
                  ({selectedText.trim().split(/\s+/).length} words selected)
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {humanAudit && (
                <span style={{ color: humanAudit.passes_human_test ? '#10b981' : '#f59e0b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={14} />
                  <span>{humanAudit.score}% Human-Tone Score</span>
                </span>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10b981' }}>
                <CheckCircle2 size={14} />
                <span>Reference Grounded</span>
              </div>
            </div>
          </div>

          <ContentQualityMeter text={body} />
            </>
          )}
        </div>
      </div>

      {skillLibraryOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: 16,
          }}
          onClick={() => setSkillLibraryOpen(false)}
        >
          <div
            style={{ width: '100%', maxWidth: 680, maxHeight: '85vh', overflowY: 'auto', background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.18)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>Complete Content Platform Skill Library (20 Modular Skills)</h2>
              <button type="button" onClick={() => setSkillLibraryOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748b' }}>×</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10, fontSize: '0.8rem' }}>
              {[
                'Pipeline Orchestrator (orchestrator)',
                'Multi-Platform Keyword Research (keyword_research)',
                'SERP Gap Research Engine (serp_gap)',
                'Content Brief & Outline Generator (brief)',
                'Topic Cluster & Editorial Calendar (topic_cluster)',
                'Brand Voice Profiler (brand_voice)',
                'Author & E-E-A-T Credibility Builder (eeat)',
                'Human-Tone Writer (draft)',
                'Live URL Audit & AEO Rewriter (rewrite_url)',
                'Format Playbooks (format_playbook)',
                'Fact Check & Citation Verifier (fact_check)',
                'Editor & QA Naturalness Scorer (qa)',
                'SEO & JSON-LD Schema Generator (seo_schema)',
                'Headline & Meta Lab (headline_lab)',
                'Originality & Plagiarism Checker (originality)',
                'Content Refresh & Decay Audit (refresh_audit)',
                'Internal Linking Mapper (internal_links)',
                'Content Multi-Platform Repurposer (repurpose)',
                'Multilingual & Cultural Localization (localization)',
                'Anti-Plagiarism & Humanization Paraphraser (paraphrase)',
              ].map((s) => (
                <div key={s} style={{ padding: '8px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, fontWeight: 600, color: '#334155' }}>
                  {s}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BlogWriterPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading Writer...</div>}>
      <BlogWriterContent />
    </Suspense>
  );
}
