import { createClient } from "@/utils/supabase/server";

export default async function TodosPage() {
  const supabase = await createClient();
  const { data: todos } = await supabase.from("todos").select();

  return (
    <ul className="mx-auto max-w-xl px-6 py-24 space-y-2">
      {todos?.map((todo) => (
        <li key={todo.id}>{todo.name}</li>
      ))}
    </ul>
  );
}
