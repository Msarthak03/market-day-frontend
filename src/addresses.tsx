import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { api, client } from "./api";
import { ErrorNote, Modal, Status } from "./ui";
const field = z.string().trim().min(1).max(50);
const fields = z.object({
  street: field,
  buildingName: field,
  city: field,
  state: field,
  country: field,
  pinCode: field,
});
const address = fields.extend({ addressId: z.number() });
type Address = z.infer<typeof address>;
export const describe = (a: Address) =>
  [a.buildingName, a.street, a.city, a.state, a.country, a.pinCode].join(", ");
export function useAddresses() {
  return useQuery({
    queryKey: ["addresses"],
    queryFn: async () =>
      z.array(address).parse((await api.get("/user/addresses")).data),
  });
}
function Editor({ item, close }: { item?: Address; close: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(fields), defaultValues: item });
  const save = useMutation({
    mutationFn: (body: z.infer<typeof fields>) =>
      item
        ? api.put("/addresses/" + item.addressId, body)
        : api.post("/addresses", body),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["addresses"] });
      close();
    },
  });
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))}>
      {fields.keyof().options.map((k) => (
        <label className="capitalize" key={k}>
          {k.replace(/[A-Z]/g, " $&")}
          <input {...register(k)} />
          <small>{errors[k]?.message}</small>
        </label>
      ))}
      <ErrorNote error={save.error} />
      <button disabled={save.isPending}>Save address</button>
    </form>
  );
}
export default function Addresses() {
  const q = useAddresses();
  const [edit, set] = useState<Address | null | undefined>();
  const remove = useMutation({
    mutationFn: (id: number) => api.delete("/addresses/" + id),
    onSuccess: () => client.invalidateQueries({ queryKey: ["addresses"] }),
  });
  return (
    <div className="stack">
      <div className="row justify-between">
        <h1>Addresses</h1>
        <button onClick={() => set(null)}>Add address</button>
      </div>
      <Status q={q} />
      <ErrorNote error={remove.error} />
      {q.data?.length === 0 && <p>No saved addresses.</p>}
      {q.data?.map((a) => (
        <article className="panel row justify-between" key={a.addressId}>
          <p>{describe(a)}</p>
          <div className="row">
            <button onClick={() => set(a)}>Edit</button>
            <button
              className="light"
              disabled={remove.isPending}
              onClick={() => {
                if (confirm("Delete this address?")) remove.mutate(a.addressId);
              }}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
      {edit !== undefined && (
        <Modal
          title={edit ? "Edit address" : "Add address"}
          close={() => set(undefined)}
        >
          <Editor item={edit || undefined} close={() => set(undefined)} />
        </Modal>
      )}
    </div>
  );
}
