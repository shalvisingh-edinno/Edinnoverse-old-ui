'use client';

function escHtml(str: string) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function SyntaxHighlight({ code }: { code: string }) {
  const lines = code.split('\n');
  return (
    <>
      {lines.map((line, i) => {
        const isComment = line.trim().startsWith('//');
        return (
          <div key={i} className="flex">
            <span className="w-7 shrink-0 text-right pr-3 select-none text-slate-400">
              {i + 1}
            </span>
            <span
              style={{ color: isComment ? '#94a3b8' : undefined }}
              dangerouslySetInnerHTML={{
                __html: isComment
                  ? escHtml(line)
                  : escHtml(line)
                      .replace(
                        /\b(void|const|int|if|else|HIGH|LOW|OUTPUT|INPUT|true|false)\b/g,
                        '<span style="color:#7c3aed">$1</span>',
                      )
                      .replace(
                        /\b(setup|loop|pinMode|digitalWrite|analogRead|delay|Serial|Wire|display)\b/g,
                        '<span style="color:#2563eb">$1</span>',
                      )
                      .replace(/\b(\d+)\b/g, '<span style="color:#d97706">$1</span>'),
              }}
            />
          </div>
        );
      })}
    </>
  );
}
