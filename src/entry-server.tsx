import { renderToString } from 'react-dom/server'
import Home from './site/Home'

/** Build-time render of the homepage, so search engines and link previews get real HTML. */
export function render(): string {
  return renderToString(<Home />)
}
