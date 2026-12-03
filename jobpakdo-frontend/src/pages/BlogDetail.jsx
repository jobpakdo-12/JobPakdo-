import React from "react";
import { useSeo } from "../hooks/useSeo";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock, BookOpen } from "lucide-react";
import Button from "../components/ui/Button";
import { EmptyState } from "../components/ui/Misc";
import { PageLoader, ErrorState } from "../components/ui/State";
import { useApi } from "../hooks/useApi";

export default function BlogDetail() {
  const { slug } = useParams();
  const { data: post, loading, error, reload } = useApi(`/blogs/${encodeURIComponent(slug)}`, null, { keepPrevious: false });

  useSeo({
    title: post?.title || "Career tips",
    description: post?.excerpt,
    image: post?.img,
    jsonLd: post ? { "@context": "https://schema.org", "@type": "Article", headline: post.title, author: { "@type": "Person", name: post.author || "JobPakdo" }, ...(post.img ? { image: post.img } : {}) } : null,
  });

  if (loading && !post) return <PageLoader />;
  if (error) {
    return (
      <div className="container-app py-16">
        {error.status === 404 ? (
          <EmptyState icon={BookOpen} title="Article not found" action={<Button as={Link} to="/blog" size="sm">All articles</Button>} />
        ) : <ErrorState error={error} onRetry={reload} />}
      </div>
    );
  }
  if (!post) return null;

  return (
    <article className="container-app max-w-3xl py-12">
      <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-texts hover:text-primary"><ArrowLeft size={15} /> All articles</Link>
      <span className="mt-6 inline-block rounded-pill bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">{post.tag}</span>
      <h1 className="mt-3 text-h2m font-semibold leading-tight text-textp md:text-h2">{post.title}</h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-texts">
        {post.author} · {post.date} · <Clock size={13} /> {post.read}
      </p>
      {post.img && <img src={post.img} alt="" className="mt-8 max-h-[420px] w-full rounded-card object-cover" />}
      <div className="mt-8 whitespace-pre-line text-[16px] leading-8 text-textp">{post.content}</div>
    </article>
  );
}
