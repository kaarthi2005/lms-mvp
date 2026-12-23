import ReactMarkdown from 'react-markdown';
// Proposed control: raw HTML is skipped; only these inert elements may render.
export function LessonMarkdown({content}:{content:string}){return <ReactMarkdown skipHtml allowedElements={['p','h1','h2','h3','h4','h5','h6','strong','em','ul','ol','li','blockquote','pre','code','hr','br']} unwrapDisallowed>{content}</ReactMarkdown>;}
