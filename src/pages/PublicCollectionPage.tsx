import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowUpRight, Check, CheckCircle2, Copy, FolderKanban, Loader2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { useDemoAuth } from '../context/DemoAuthContext';
import { useToast } from '../context/ToastContext';
import { buildCollectionShareUrl, fetchCollectionBySlug, type SocialCollection } from '../lib/social';

export function PublicCollectionPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const decodedSlug = decodeURIComponent(slug);
  const { isSupabaseEnabled } = useDemoAuth();
  const { showToast } = useToast();

  const [collection, setCollection] = useState<SocialCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!isSupabaseEnabled) {
      setLoading(false);
      return;
    }
    fetchCollectionBySlug(decodedSlug)
      .then((col) => {
        if (active) setCollection(col);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isSupabaseEnabled, decodedSlug]);

  const handleCopy = async () => {
    const url = buildCollectionShareUrl(window.location.origin, collection?.slug ?? decodedSlug);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast('Course share link copied.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Could not copy link.', 'info');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col theme-smooth">
      <Navbar />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <Link
          to="/community"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Community
        </Link>

        {loading ? (
          <div className="surface-card rounded-3xl p-12 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)] mx-auto" />
          </div>
        ) : !collection ? (
          <div className="surface-card rounded-3xl p-10 text-center space-y-4">
            <AlertCircle className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <h1 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
              {isSupabaseEnabled ? 'Collection not found' : 'Collections require Supabase'}
            </h1>
            <p className="text-sm text-[var(--text-muted)]">
              {isSupabaseEnabled
                ? 'This collection may be private or the link is incorrect.'
                : 'Connect Supabase to view shared public and unlisted courses.'}
            </p>
            <Link to="/community"><Button size="sm">Explore Community</Button></Link>
          </div>
        ) : (
          <div className="space-y-6">
            <header className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation space-y-4">
              <div className="h-2.5 w-24 rounded-full" style={{ backgroundColor: collection.coverAccent }} />
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">
                    {collection.category} · {collection.items.length}{' '}
                    {collection.items.length === 1 ? 'lesson' : 'lessons'}
                  </p>
                  <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">
                    {collection.title}
                  </h1>
                  {collection.description && (
                    <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">{collection.description}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <span>Curated by</span>
                    {collection.curatorUsername ? (
                      <Link
                        to={`/u/${encodeURIComponent(collection.curatorUsername)}`}
                        className="font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)]"
                      >
                        {collection.curatorName}
                      </Link>
                    ) : (
                      <span className="font-semibold text-[var(--text-heading)]">{collection.curatorName}</span>
                    )}
                    {collection.curatorVerified && (
                      <span className="inline-flex items-center gap-1 text-[var(--accent-success)] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void handleCopy()}>
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Share'}
                </Button>
              </div>
            </header>

            {collection.items.length === 0 ? (
              <div className="surface-card rounded-3xl p-10 text-center space-y-2">
                <FolderKanban className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
                <p className="text-sm text-[var(--text-muted)]">No lessons added to this course yet.</p>
              </div>
            ) : (
              <ol className="space-y-3">
                {collection.items.map((item, idx) => (
                  <li key={item.publicationId} className="surface-card rounded-2xl p-5 flex items-center justify-between gap-4 soft-elevation">
                    <div className="flex items-start gap-4 min-w-0">
                      <span className="w-8 h-8 rounded-xl surface-secondary font-mono text-xs font-semibold text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {item.contentType || item.category} · {item.language} · {item.durationLabel}
                        </p>
                        <Link
                          to={`/p/${encodeURIComponent(item.slug)}`}
                          className="font-editorial text-lg font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)] block truncate"
                        >
                          {item.title}
                        </Link>
                      </div>
                    </div>
                    <Link
                      to={`/p/${encodeURIComponent(item.slug)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] shrink-0"
                    >
                      Open
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
