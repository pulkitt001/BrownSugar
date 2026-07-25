export default function Loading() {
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center px-4" role="status" aria-label="Loading">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
    </div>
  );
}
