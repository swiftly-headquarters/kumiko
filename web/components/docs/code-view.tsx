import { useHighlightedCode } from "@/hooks/use-highlighted-code"
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockLine,
} from "@/components/ui/code-block"

export function CodeView({
  code,
  language = "tsx",
  className,
}: {
  code: string
  language?: string
  className?: string
}) {
  const lines = useHighlightedCode(code, language)
  return (
    <CodeBlock className={className}>
      <div className="relative min-w-0">
        <CodeBlockCopyButton
          value={code}
          className="absolute top-2 right-2 z-10"
        />
        <CodeBlockContent className="mr-10 max-h-[32rem]">
          {lines.map((line, i) => (
            <CodeBlockLine key={i}>{line}</CodeBlockLine>
          ))}
        </CodeBlockContent>
      </div>
    </CodeBlock>
  )
}
