import { notFound } from "next/navigation";
import PostEditForm from "@/components/posts/PostEditForm";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Edit post" };

export default async function EditPostPage({ params }) {
  const post = await fetchFromApi(`/posts/${encodeURIComponent((await params).postId)}`);
  if (!post?.isOwn) {
    notFound();
  }
  return (
    <>
      <h1 className="mb-6 text-[1.75rem] font-bold">Edit post</h1>
      <PostEditForm post={post} />
    </>
  );
}
