import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "./api";
import { refresh } from "./admin";
import { useCategories } from "./catalog";
import { ErrorNote, Modal, Status } from "./ui";
export default function Categories() {
  const q = useCategories();
  const [item, set] = useState<{ id?: number; categoryName: string }>();
  const save = useMutation({
    mutationFn: (categoryName: string) =>
      item?.id
        ? api.put("/admin/categories/" + item.id, { categoryName })
        : api.post("/public/categories", { categoryName }),
    onSuccess: async () => {
      set(undefined);
      await refresh();
    },
  });
  const del = useMutation({
    mutationFn: (id: number) => api.delete("/admin/categories/" + id),
    onSuccess: refresh,
  });
  return (
    <>
      <h1>Categories</h1>
      <div>
        <button
          onClick={() => {
            save.reset();
            set({ categoryName: "" });
          }}
        >
          New category
        </button>
      </div>
      <Status q={q} />
      <ErrorNote error={del.error} />
      {q.data?.length === 0 && <p>No categories yet.</p>}
      {q.data?.map((c) => (
        <article className="row panel" key={c.id}>
          <h3 className="mr-auto">{c.categoryName}</h3>
          <button
            onClick={() => {
              save.reset();
              set(c);
            }}
          >
            Edit
          </button>
          <button
            disabled={del.isPending}
            className="light"
            onClick={() => {
              if (
                confirm(
                  "Delete " +
                    c.categoryName +
                    " and all products in this category?",
                )
              )
                del.mutate(c.id);
            }}
          >
            Delete
          </button>
        </article>
      ))}
      {item && (
        <Modal
          title={item.id ? "Edit category" : "New category"}
          close={() => set(undefined)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(
                String(new FormData(e.currentTarget).get("name")).trim(),
              );
            }}
          >
            <label>
              Category name
              <input
                name="name"
                required
                minLength={5}
                defaultValue={item.categoryName}
                onChange={(e) =>
                  e.target.setCustomValidity(
                    e.target.value.trim().length < 5
                      ? "Use at least five characters"
                      : "",
                  )
                }
              />
            </label>
            <ErrorNote error={save.error} />
            <button disabled={save.isPending}>Save category</button>
          </form>
        </Modal>
      )}
    </>
  );
}
