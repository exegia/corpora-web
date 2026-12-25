import { AnimatedSidebarPanelContext } from "@exegia/corpora-ui"
import { useContext } from "react"
import { default as Logo } from "@/components/logo"
import Wordmark from "@/components/logo/wordmark"

export function Header() {
    // Folds with the rail: the wordmark slides to nothing, the logo stays put.
    const collapsed = useContext(AnimatedSidebarPanelContext)?.collapsed ?? false

    return (
        <div className="flex flex-1 items-center justify-center">
            <Logo className="h-8 w-8 shrink-0 fill-corpora-mark" />
            <span
                className={`overflow-hidden text-foreground transition-[max-width,opacity,margin] duration-200 ${
                    collapsed ? "ml-0 max-w-0 opacity-0" : "ml-1 max-w-40 opacity-100"
                }`}>
                <Wordmark className="h-8 w-auto max-w-none" />
            </span>
        </div>
    )
}
