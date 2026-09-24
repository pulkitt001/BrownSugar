import CategoryEditor from "@/components/admin/CategoryEditor";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CategoryEditor categoryId={id} />;
}
