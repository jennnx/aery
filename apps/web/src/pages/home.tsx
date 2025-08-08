import { useAuth } from "@workos-inc/authkit-react";

export default function Home() {
  const { user } = useAuth();

  return (
    <div>
      <h1>Hello World</h1>
      {JSON.stringify(user)}
    </div>
  );
}
