import { Link } from "react-router-dom";
import { Button } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 text-center">
      <div>
        <img src="/investorlamp.svg" alt="" className="mx-auto h-12 opacity-60" />
        <p className="mt-6 font-mono text-sm text-primary-glow">404</p>
        <h1 className="mt-2 text-2xl font-semibold">This lamp is empty.</h1>
        <p className="mt-2 text-sm text-muted-foreground">The page you wished for doesn't exist.</p>
        <Link to="/" className="mt-6 inline-block">
          <Button>Back home</Button>
        </Link>
      </div>
    </div>
  );
}
