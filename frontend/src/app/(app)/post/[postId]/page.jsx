import { notFound } from "next/navigation";
import { cache } from "react";
import CommentSection from "@/components/comments/CommentSection";
import PostCard from "@/components/posts/PostCard";
import { getCurrentUser } from "@/lib/current-user";
import { fetchFromApi } from "@/lib/server-api";

// The page and its title both need the post, but one request is enough
const getPost = cache((id) => fetchFromApi(`/posts/${encodeURIComponent(id)}`));

export async function generateMetadata({ params }) {
  const post = await getPost((await params).postId);
  if (!post) {
    return { title: "Post not available" };
  }
  const { author, text } = post;
  return { title: `Post by ${author.displayName}`, description: text.slice(0, 160) || undefined };
}

export default async function PostPage({ params }) {
  const post = await getPost((await params).postId);
  if (!post) {
    notFound();
  }
  // null: an author who has left a private community still sees the own post there,
  // but not what the members write about it
  const [user, comments] = await Promise.all([getCurrentUser(), fetchFromApi(`/posts/${post.id}/comments`)]);

  return (
    <>
      <h1 className="sr-only">Post by {post.author.displayName}</h1>
      <PostCard post={post} isFull />
      <section id="comments" aria-labelledby="comments-title" className="mt-8">
        <h2 id="comments-title" className="mb-5 text-[1.375rem] font-semibold">
          Comments
        </h2>
        {comments ? (
          <CommentSection
            postId={post.id}
            firstPage={comments}
            isLoggedIn={user !== null}
            canInteract={post.canInteract}
          />
        ) : (
          <p className="text-muted">Only members of the community can see the comments.</p>
        )}
      </section>
    </>
  );
}
