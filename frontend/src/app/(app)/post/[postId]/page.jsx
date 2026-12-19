import { notFound } from "next/navigation";
import { cache } from "react";
import PostCard from "@/components/posts/PostCard";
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
  return (
    <>
      <h1 className="sr-only">Post by {post.author.displayName}</h1>
      <PostCard post={post} isFull />
    </>
  );
}
