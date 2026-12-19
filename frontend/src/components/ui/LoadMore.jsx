import Button from "./Button";
import Notice from "./Notice";

// The end of a list from usePagedList
export default function LoadMore({ list }) {
  return (
    <>
      {list.error && <Notice isError>{list.error}</Notice>}
      {list.hasMore && (
        <Button variant="secondary" isLoading={list.isLoading} onClick={list.loadMore} className="mt-4 w-full">
          Show more
        </Button>
      )}
    </>
  );
}
