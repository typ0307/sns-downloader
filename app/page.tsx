"use client";

import { FormEvent, useState } from "react";

type Language = "ko" | "en" | "ja" | "zh";
const text = {
  ko: { caption: "Instagram 게시물·릴스·스토리, X 게시물, Pinterest 핀의 미디어를 다운로드하세요.", url: "게시물 URL", examples: "Instagram · X · Pinterest 지원", cookies: "cookies.txt (선택 — 로그인이 필요한 콘텐츠)", submit: "미디어 추출", busy: "추출 중…", note: "미디어는 서버에 저장되지 않습니다. 단일 미디어는 원본 파일로, 여러 파일은 ZIP으로 전달됩니다.", error: "요청을 처리하지 못했습니다. URL을 확인하고 다시 시도해 주세요.", errors: { UNSUPPORTED_URL: "지원하지 않는 URL입니다. Instagram, X, Pinterest 핀 링크를 입력해 주세요.", INVALID_COOKIE_FILE: "Netscape 형식의 유효한 cookies.txt 파일을 선택해 주세요.", LOGIN_REQUIRED: "로그인이 필요합니다. 유효한 cookies.txt를 업로드해 주세요.", RATE_LIMITED: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.", MEDIA_NOT_FOUND: "다운로드할 미디어를 찾지 못했습니다.", EXTRACT_FAILED: "미디어 추출에 실패했습니다. 공개 링크인지 확인하거나 cookies.txt를 업로드해 주세요." }, ready: "다운로드가 시작되었습니다." },
  en: { caption: "Download media from Instagram posts, Reels, Stories, X posts, and Pinterest pins.", url: "Post URL", examples: "Instagram · X · Pinterest supported", cookies: "cookies.txt (optional — for login-required content)", submit: "Extract media", busy: "Extracting…", note: "Media is not stored on the server. Single files download in their original format; multiple files are delivered as a ZIP.", error: "Could not process the request. Check the URL and try again.", errors: { UNSUPPORTED_URL: "Unsupported URL. Enter an Instagram, X, or Pinterest pin link.", INVALID_COOKIE_FILE: "Choose a valid Netscape-format cookies.txt file.", LOGIN_REQUIRED: "Login required. Please upload a valid cookies.txt.", RATE_LIMITED: "Too many requests. Please try again shortly.", MEDIA_NOT_FOUND: "No downloadable media was found.", EXTRACT_FAILED: "Media extraction failed. Check the public link or upload cookies.txt." }, ready: "Your download is starting." },
  ja: { caption: "Instagram の投稿・リール・ストーリー、X の投稿、Pinterest のピンからメディアをダウンロード。", url: "投稿URL", examples: "Instagram · X · Pinterest に対応", cookies: "cookies.txt（任意 — ログインが必要なコンテンツ用）", submit: "メディアを抽出", busy: "抽出中…", note: "メディアはサーバーに保存されません。単一ファイルは元の形式で、複数ファイルはZIPでダウンロードされます。", error: "処理できませんでした。URLを確認して再試行してください。", errors: { UNSUPPORTED_URL: "未対応のURLです。Instagram、X、Pinterest のピンを入力してください。", INVALID_COOKIE_FILE: "有効なNetscape形式の cookies.txt を選択してください。", LOGIN_REQUIRED: "ログインが必要です。有効な cookies.txt をアップロードしてください。", RATE_LIMITED: "リクエストが多すぎます。しばらくしてから再試行してください。", MEDIA_NOT_FOUND: "ダウンロードできるメディアがありません。", EXTRACT_FAILED: "抽出に失敗しました。公開リンクを確認するか cookies.txt をアップロードしてください。" }, ready: "ダウンロードを開始します。" },
  zh: { caption: "下载 Instagram 帖子、Reels、Stories、X 帖子和 Pinterest 图钉中的媒体。", url: "帖子链接", examples: "支持 Instagram · X · Pinterest", cookies: "cookies.txt（可选 — 用于需要登录的内容）", submit: "提取媒体", busy: "正在提取…", note: "媒体不会保存在服务器上。单个媒体将以原始文件下载，多个文件将打包为 ZIP。", error: "无法处理请求。请检查链接后重试。", errors: { UNSUPPORTED_URL: "不支持此链接。请输入 Instagram、X 或 Pinterest 图钉链接。", INVALID_COOKIE_FILE: "请选择有效的 Netscape 格式 cookies.txt 文件。", LOGIN_REQUIRED: "需要登录。请上传有效的 cookies.txt。", RATE_LIMITED: "请求过多，请稍后重试。", MEDIA_NOT_FOUND: "未找到可下载的媒体。", EXTRACT_FAILED: "媒体提取失败。请检查公开链接或上传 cookies.txt。" }, ready: "下载即将开始。" },
} as const;

const labels: Record<Language, string> = { ko: "한국어", en: "English", ja: "日本語", zh: "中文" };

export default function Home() {
  const [language, setLanguage] = useState<Language>("ko");
  const [url, setUrl] = useState("");
  const [cookieFile, setCookieFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const t = text[language];

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const cookies = cookieFile ? await cookieFile.text() : undefined;
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, cookies }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        const code = result.error as keyof typeof t.errors | undefined;
        setMessage((code && t.errors[code]) || t.error);
        return;
      }
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const disposition = response.headers.get("Content-Disposition") || "";
      const filename = /filename="([^"]+)"/.exec(disposition)?.[1];
      anchor.href = downloadUrl;
      anchor.download = filename || `sns-media-${Date.now()}.${response.headers.get("Content-Type") === "application/zip" ? "zip" : "mp4"}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);
      setMessage(t.ready);
    } catch {
      setMessage(t.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="SNS Downloader home"><span className="brand-icon">S</span><span>social<span className="brand-muted">/save</span></span></a>
        <label className="language-select"><span className="sr-only">Language</span><select value={language} onChange={(event) => setLanguage(event.target.value as Language)}>{Object.entries(labels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>
      </header>
      <section className="hero" id="top">
        <div className="eyebrow"><span className="status-dot" /> FREE MEDIA DOWNLOADER</div>
        <h1>Keep the moments<br /><span>worth keeping.</span></h1>
        <p className="hero-copy">{t.caption}</p>
        <div className="platforms"><span><i className="instagram-mark">◎</i> Instagram</span><span><i className="x-mark">𝕏</i> X</span><span><i className="pin-mark">⌖</i> Pinterest</span></div>
      </section>
      <section className="download-card" aria-label="Media download form">
        <div className="card-heading"><div><span className="step">01</span><h2>Paste a link</h2></div><span className="quality-badge">ORIGINAL QUALITY</span></div>
        <form onSubmit={onSubmit}>
          <label className="field-label" htmlFor="url">{t.url}</label>
          <div className="url-field"><span className="link-icon">↗</span><input id="url" type="url" required placeholder="https://www.instagram.com/p/..." value={url} onChange={(event) => setUrl(event.target.value)} /></div>
          <p className="field-hint">{t.examples}</p>
          <label className="cookie-upload"><span className="upload-icon">＋</span><span className="upload-text"><strong>{t.cookies}</strong><small>{cookieFile?.name ?? "Netscape cookie file · max 1 MB"}</small></span><input type="file" accept=".txt,text/plain" onChange={(event) => setCookieFile(event.target.files?.[0] ?? null)} /></label>
          <button className="submit-button" type="submit" disabled={busy || !url.trim()}><span>{busy ? t.busy : t.submit}</span><span className="button-arrow">{busy ? <span className="spinner" /> : "↗"}</span></button>
        </form>
        <p className={`feedback ${message ? "visible" : ""}`} role="status">{message || " "}</p>
      </section>
      <footer className="page-footer"><span className="privacy-icon">⌑</span><span>{t.note}</span></footer>
    </main>
  );
}
