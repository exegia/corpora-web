import TypeLabel from "@/components/project/detail/type-label"
import type { ClassifyDialogProps } from "@/components/project/detail/types"
import type { ActionResult } from "@/components/project/types"
import { Button } from "@/components/ui/button"
import {
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxEmpty,
    ComboboxItem,
    ComboboxList,
    ComboboxPopup,
    ComboboxValue,
} from "@/components/ui/combobox"
import {
    Dialog,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogPanel,
    DialogPopup,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    DOCUMENT_TYPES,
    type DocumentType,
    LANGUAGE_TYPES,
    type LanguageType,
    SCRIPTURAL_TYPES,
} from "@/lib/projects";
import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";

/**
 * Document type + source languages (FR-005, FR-006, FR-009): `scripture`
 * requires one or more source languages, the other document types none. The
 * types are Core's DocumentType; the DB CHECK remains the enforcement of record.
 */
export default function ClassifyDialog({ open, onOpenChange, current }: ClassifyDialogProps) {
    const fetcher = useFetcher<ActionResult>()
    const submittedRef = useRef(false)
    const [type, setType] = useState<DocumentType | "">(current.type ?? "")
    const [languages, setLanguages] = useState<LanguageType[]>(current.languages)
    const busy = fetcher.state !== "idle"

    const needsLanguage = (SCRIPTURAL_TYPES as readonly string[]).includes(type)
    const languageItems = LANGUAGE_TYPES.map(language => ({
        value: language,
        label: language.charAt(0).toUpperCase() + language.slice(1),
    }))
    const selectedLanguageItems = languageItems.filter(item => languages.includes(item.value))
    const incomplete = needsLanguage && languages.length === 0

    useEffect(() => {
        if (open) {
            setType(current.type ?? "")
            setLanguages(current.languages)
        }
    }, [open, current.type, current.languages])

    useEffect(() => {
        if (submittedRef.current && fetcher.state === "idle" && fetcher.data?.ok) {
            submittedRef.current = false
            onOpenChange(false)
        }
    }, [fetcher.state, fetcher.data, onOpenChange])

    const submit = () => {
        submittedRef.current = true
        fetcher.submit({ intent: "classify", type, languages: languages.join(",") }, { method: "post" })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogPopup>
                <DialogHeader>
                    <DialogTitle>Classify project</DialogTitle>
                    <DialogDescription>
                        Pick the document type that drives this project's conversion. Scripture asks for one or more
                        source languages.
                    </DialogDescription>
                </DialogHeader>
                <DialogPanel className="flex flex-col gap-4">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="classify-type">Type</Label>
                        <Select
                            value={type}
                            onValueChange={next => {
                                const nextType = String(next ?? "") as DocumentType | ""
                                setType(nextType)
                                // FR-009: a type switch drops languages that no longer apply.
                                if (!(SCRIPTURAL_TYPES as readonly string[]).includes(nextType)) {
                                    setLanguages([])
                                }
                            }}>
                            <SelectTrigger className="w-full" id="classify-type">
                                <SelectValue>{(value: DocumentType | "") => <TypeLabel type={value} />}</SelectValue>
                            </SelectTrigger>
                            <SelectPopup>
                                <SelectItem value="">
                                    <span className="text-muted-foreground">Unclassified</span>
                                </SelectItem>
                                {DOCUMENT_TYPES.map(documentType => (
                                    <SelectItem key={documentType} value={documentType}>
                                        <TypeLabel type={documentType} />
                                    </SelectItem>
                                ))}
                            </SelectPopup>
                        </Select>
                    </div>
                    {needsLanguage && (
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="classify-languages">Source languages</Label>
                            <Combobox
                                items={languageItems}
                                multiple
                                value={selectedLanguageItems}
                                onValueChange={next =>
                                    setLanguages((next as { value: LanguageType }[]).map(item => item.value))
                                }>
                                <ComboboxChips>
                                    <ComboboxValue>
                                        {(value: { value: LanguageType; label: string }[]) => (
                                            <>
                                                {value?.map(item => (
                                                    <ComboboxChip key={item.value} aria-label={item.label}>
                                                        {item.label}
                                                    </ComboboxChip>
                                                ))}
                                                <ComboboxChipsInput
                                                    id="classify-languages"
                                                    placeholder={value.length > 0 ? undefined : "Pick languages…"}
                                                />
                                            </>
                                        )}
                                    </ComboboxValue>
                                </ComboboxChips>
                                <ComboboxPopup>
                                    <ComboboxEmpty>No language found.</ComboboxEmpty>
                                    <ComboboxList>
                                        {(item: { value: LanguageType; label: string }) => (
                                            <ComboboxItem key={item.value} value={item}>
                                                {item.label}
                                            </ComboboxItem>
                                        )}
                                    </ComboboxList>
                                </ComboboxPopup>
                            </Combobox>
                        </div>
                    )}
                    {fetcher.data?.ok === false && fetcher.data.error && (
                        <p role="alert" className="text-sm text-destructive">
                            {fetcher.data.error}
                        </p>
                    )}
                </DialogPanel>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                        <X aria-hidden="true" className="size-4" />
                        Cancel
                    </Button>
                    <Button type="button" onClick={submit} disabled={busy || incomplete}>
                        <Check aria-hidden="true" className="size-4" />
                        Save classification
                    </Button>
                </DialogFooter>
            </DialogPopup>
        </Dialog>
    )
}
