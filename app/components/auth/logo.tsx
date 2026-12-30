import Logo from "@/components/logo"
import Wordmark from "@/components/logo/wordmark"

/** Brand mark rendered above every auth card's title. */
export default function AuthLogo() {
    return (
        <div className="mb-6 flex w-full flex-row items-center justify-start gap-1">
            <Logo className="size-10 fill-corpora-mark" />
            {/* The auth card forces any svg without a `size-*` class into a 2rem square. */}
            <Wordmark className="size-auto h-10 text-foreground" />
        </div>
    )
}
