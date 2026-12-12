import type { Category } from "@prisma/client";
import { createCategoryAction, updateCategoryAction } from "@/app/admin/categories/actions";
import { SubmitButton } from "@/components/admin/submit-button";

export function CategoryForm({ category }: { category?: Category }) {
  return <form action={category ? updateCategoryAction : createCategoryAction} className="admin-form-grid">{category && <input type="hidden" name="id" value={category.id} />}<label>Category name<input name="name" required minLength={2} maxLength={100} defaultValue={category?.name} /></label><label>URL slug<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={category?.slug} placeholder="home-and-living" /></label><label className="form-wide">Description<textarea name="description" maxLength={1000} rows={3} defaultValue={category?.description ?? ""} /></label><label className="form-wide">Image URL <small>(optional HTTPS URL)</small><input name="image" type="url" defaultValue={category?.image ?? ""} /></label><div className="form-checks"><label><input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} /> Active category</label></div><div className="form-actions"><a href="/admin/categories" className="admin-cancel">Cancel</a><SubmitButton className="admin-primary">{category ? "Save changes" : "Create category"}</SubmitButton></div></form>;
}
