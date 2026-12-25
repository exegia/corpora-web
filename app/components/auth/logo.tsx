import Logo from "@/components/logo"
import Wordmark from "@/components/logo/wordmark"

/** Brand mark rendered above every auth card's title. */
export default function AuthLogo() {
    return (
        <div className="mb-6 flex w-full flex-row items-center justify-start gap-1">
            <Logo className="size-10 fill-corpora-mark" />
            <Wordmark className="h-10 w-auto text-foreground" />
        </div>
    )
}
