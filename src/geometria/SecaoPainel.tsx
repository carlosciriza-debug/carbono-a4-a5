import type {ReactNode} from 'react'
import './secaoPainel.css'
export function SecaoPainel({titulo,children}:{titulo:string;children:ReactNode}){return <details className="cr-secao"><summary>{titulo}</summary><div className="cr-conteudo">{children}</div></details>}
