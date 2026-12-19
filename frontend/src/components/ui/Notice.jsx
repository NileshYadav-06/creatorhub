// A short message about what just happened, for example above a form.
// Screen readers read errors at once, and successes when they are ready.
export default function Notice({ isError = false, children }) {
  return (
    <p
      role={isError ? "alert" : "status"}
      className={`rounded-control border px-4 py-3 ${isError ? "border-danger text-danger" : "border-success text-success"}`}
    >
      {children}
    </p>
  );
}
