import { feedSources, resourceSites, videoChannels, videoCount } from '../notices/credits'
import notices from '../notices/libraries.json'
import orbitronLicense from '../notices/orbitron-OFL.txt?raw'
import { reflow } from '../notices/reflow'
import './NoticesPage.css'

const YOUTUBE_TERMS = 'https://www.youtube.com/t/terms'
const GOOGLE_PRIVACY = 'https://policies.google.com/privacy'
const SOURCE_CODE = 'https://github.com/Tjazz-7/dhruvast'
const CLAUDE_CODE = 'https://claude.com/claude-code'
const AGPL = 'https://www.gnu.org/licenses/agpl-3.0.html'

// Everything in Dhruvast that came from someone else, and the terms it comes
// with. The libraries' licenses ask that their notices travel with the app.
function NoticesPage() {
  const channels = videoChannels()
  const sources = feedSources()
  const sites = resourceSites()

  return (
    <div className="notices">
      <header className="notices-header">
        <p className="notices-eyebrow">Credits &amp; notices</p>
        <h1>Built on others’ work</h1>
        <p className="notices-sub">
          Dhruvast is made from open-source code, a free font, and other people’s videos, writing, and
          courses. Here is whose they are, and the terms each comes with.
        </p>
      </header>

      <section className="notices-section" aria-labelledby="notices-dhruvast">
        <h2 id="notices-dhruvast">Dhruvast</h2>
        <p>© 2026 Dhruvast. The app’s own code, design, writing, and art, including Pip and the star.</p>
        <p>
          Designed and directed by Dhruvast’s owner, and built with{' '}
          <a href={CLAUDE_CODE} target="_blank" rel="noreferrer">
            Claude Code
          </a>
          .
        </p>
        <p>
          <a href={SOURCE_CODE} target="_blank" rel="noreferrer">
            Dhruvast’s own code
          </a>{' '}
          is free to use, change, and share under the{' '}
          <a href={AGPL} target="_blank" rel="noreferrer">
            GNU Affero General Public License, version 3
          </a>
          . It comes with no warranty. Anyone who wants to use it on other terms, such as in a closed-source
          product, can ask for a commercial license.
        </p>
      </section>

      <section className="notices-section" aria-labelledby="notices-libraries">
        <h2 id="notices-libraries">Open-source libraries</h2>
        <p>
          The app’s code includes these {notices.libraries.length} libraries. Each is used under the license
          below, and its notice is reproduced as the license asks. Open one to read it.
        </p>
        <ul className="notices-list">
          {notices.libraries.map((library) => (
            <li key={library.name}>
              <details>
                <summary>
                  <span className="notices-name">{library.name}</span>
                  <span className="notices-meta">
                    {library.version} · {library.license}
                  </span>
                </summary>
                <pre>{reflow(library.text)}</pre>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section className="notices-section" aria-labelledby="notices-font">
        <h2 id="notices-font">Font</h2>
        <p>
          Headings use Orbitron, copyright 2018 The Orbitron Project Authors, under the SIL Open Font
          License 1.1. It is loaded from Google Fonts.
        </p>
        <details>
          <summary>
            <span className="notices-name">Orbitron license</span>
            <span className="notices-meta">OFL-1.1</span>
          </summary>
          <pre>{reflow(orbitronLicense.trim())}</pre>
        </details>
      </section>

      <section className="notices-section" aria-labelledby="notices-videos">
        <h2 id="notices-videos">Feed videos</h2>
        <p>
          The Feed’s {videoCount()} videos and their preview images belong to the channels that made them. They
          aren’t copied into Dhruvast: each preview loads from YouTube, and each video plays in YouTube’s own
          player, under the{' '}
          <a href={YOUTUBE_TERMS} target="_blank" rel="noreferrer">
            YouTube Terms of Service
          </a>
          , and YouTube handles what it sees as the{' '}
          <a href={GOOGLE_PRIVACY} target="_blank" rel="noreferrer">
            Google Privacy Policy
          </a>{' '}
          describes.
        </p>
        <p className="notices-label">Channels</p>
        <ul className="notices-chips">
          {channels.map((channel) => (
            <li key={channel}>{channel}</li>
          ))}
        </ul>
      </section>

      <section className="notices-section" aria-labelledby="notices-facts">
        <h2 id="notices-facts">Feed facts and activities</h2>
        <p>
          Quick facts and activities are written in Dhruvast’s own words from these sources, and each one
          links to its source in the Feed.
        </p>
        <ul className="notices-chips">
          {sources.map((source) => (
            <li key={source.label}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="notices-section" aria-labelledby="notices-resources">
        <h2 id="notices-resources">Roadmap resources and courses</h2>
        <p>
          Roadmap steps link to free resources on {sites.length} sites. Those pages, and everything on
          them, belong to their owners; Dhruvast only links to them. University course names and links
          come from each university’s public course pages.
        </p>
        <ul className="notices-chips">
          {sites.map((site) => (
            <li key={site}>{site}</li>
          ))}
        </ul>
      </section>

      <section className="notices-section" aria-labelledby="notices-affiliation">
        <h2 id="notices-affiliation">No endorsement</h2>
        <p>
          Dhruvast isn’t affiliated with or endorsed by any of the creators, sites, companies, or
          universities named here. Their names are used only to say where something came from.
        </p>
      </section>
    </div>
  )
}

export default NoticesPage
