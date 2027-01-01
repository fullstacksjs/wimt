import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Flame,
  LayoutGrid,
  List,
  MessageCircle,
  Plus,
  Search,
  Share2,
  Upload,
  X,
  Folder,
  Copy,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import { categories } from './categories'
import { Art, Sculpture } from './art'
import './style.css'

function age(created) {
  const min = Math.floor((Date.now() - created) / 60000)
  return min < 1
    ? 'just now'
    : min < 60
      ? min + 'm ago'
      : min < 1440
        ? Math.floor(min / 60) + 'h ago'
        : Math.floor(min / 1440) + 'd ago'
}

function Avatar({ user }) {
  return <img className="avatar" alt="" src={'/' + user.avatar + '.jpg'} />
}

function Vote({ p, act }) {
  return (
    <button
      aria-pressed={!!p.vote}
      aria-label={'Upvote ' + p.title + ', ' + p.votes + ' votes'}
      className="vote"
      onClick={() => act('vote', p.id)}
    >
      <ChevronUp />
      {p.votes}
    </button>
  )
}
function Save({ p, act }) {
  return (
    <button
      aria-label={(p.save ? 'Unsave ' : 'Save ') + p.title}
      className="icon"
      aria-pressed={!!p.save}
      onClick={() => act('save', p.id)}
    >
      <Bookmark fill={p.save ? 'currentColor' : 'none'} />
    </button>
  )
}

function Card({ p, act, open }) {
  return (
    <article>
      <Art project={p} />
      <div className="info">
        <div className="headline">
          <h2>
            <button className="open" onClick={() => open(p.id)}>
              {p.title}
            </button>
          </h2>
          <Vote p={p} act={act} />
        </div>
        <p>{p.description}</p>
        <div className="byline">
          <Avatar user={p} />
          <b>{p.name}</b>
          <span>·</span>
          <time>{age(p.created)}</time>
          <button
            className="count"
            aria-label={'Comments on ' + p.title}
            onClick={() => open(p.id, true)}
          >
            <MessageCircle />
            {p.comments.length}
          </button>
          <Save p={p} act={act} />
        </div>
      </div>
    </article>
  )
}

function Modal({ close, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current.showModal()
    return () => dialog.current?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="modal">
        <button aria-label="Close" className="icon close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}

function Details({ p, act, following, me, comment }) {
  const input = useRef(null)
  const [share, setShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const url = location.origin + location.pathname + '#project/' + p.id
  useEffect(() => {
    if (comment) input.current.focus()
  }, [comment])
  async function copy() {
    setShare(true)
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  async function post(e) {
    e.preventDefault()
    if (await act('comment', p.id, { body: input.current.value })) input.current.value = ''
  }
  return (
    <>
      <div className="eyebrow">
        {p.category}
        {p.demo ? ' · Sample project' : ''}
      </div>
      <h2>{p.title}</h2>
      <p>{p.description}</p>
      <div className="creator">
        <Avatar user={p} />
        <b>
          {p.maker ? 'Hunted by ' : ''}
          {p.name}
        </b>
        <time>{age(p.created)}</time>
        {me.id !== p.owner && (
          <button className="soft" onClick={() => act('follow', p.owner)}>
            {following ? 'Following' : '+ Follow'}
          </button>
        )}
      </div>
      {p.maker && <p className="credit">Made by {p.maker}</p>}
      <Art project={p} />
      <div className="actions">
        <Vote p={p} act={act} />
        <Save p={p} act={act} />
        <button className="icon" aria-label="Share project" onClick={copy}>
          <Share2 />
        </button>
        {p.url && (
          <a className="primary" target="_blank" rel="noopener noreferrer" href={p.url}>
            Visit
            <ArrowUpRight />
          </a>
        )}
      </div>
      {share && (
        <div className="share">
          <input readOnly value={url} onFocus={(e) => e.target.select()} />
          <button onClick={copy}>
            {copied ? (
              <>
                <Check /> Copied
              </>
            ) : (
              <>
                <Copy /> Copy
              </>
            )}
          </button>
        </div>
      )}
      {p.question && (
        <div className="question">
          <b>Feedback wanted</b>
          <p>{p.question}</p>
        </div>
      )}
      <h3>Comments ({p.comments.length})</h3>
      <form className="comment" onSubmit={post}>
        <input
          required
          maxLength={1000}
          ref={input}
          placeholder="Share your thoughts…"
          aria-label="Your comment"
        />
        <button className="primary" aria-label="Post comment">
          <ArrowUp />
        </button>
      </form>
      {p.comments.map((c) => (
        <div key={c.id} className="reply">
          <Avatar user={c} />
          <div>
            <b>{c.name}</b> <time>{age(c.created)}</time>
            <p>{c.body}</p>
          </div>
        </div>
      ))}
    </>
  )
}

async function makeCover(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1100 / bitmap.width, 800 / bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width * scale
  canvas.height = bitmap.height * scale
  const context = canvas.getContext('2d')
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.84)
}

function Submit({ act }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [hunting, setHunting] = useState(false)
  const [file, setFile] = useState('')
  async function submit(e) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.target))
    setBusy(true)
    try {
      fields.image = fields.image.size ? await makeCover(fields.image) : ''
      await act('submit', null, fields)
    } catch {
      setError('Choose a valid image and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <h2>Submit a project</h2>
      <p>Share what you made or hunt a project you found.</p>
      <form className="fields" onSubmit={submit}>
        <div className="kind">
          <button type="button" aria-pressed={!hunting} onClick={() => setHunting(false)}>
            I made this
          </button>
          <button type="button" aria-pressed={hunting} onClick={() => setHunting(true)}>
            I found this
          </button>
        </div>
        {hunting && (
          <label>
            Made by
            <input name="maker" placeholder="Maker or team name" required maxLength={60} />
          </label>
        )}
        <label>
          Project name
          <input name="title" placeholder="What’s it called?" required maxLength={48} />
        </label>
        <label>
          Short description
          <textarea
            name="description"
            rows={2}
            placeholder="What does it do?"
            required
            maxLength={140}
          />
        </label>
        <label>
          Category
          <select name="category" required defaultValue="">
            <option disabled value="">
              Choose a category
            </option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Project link {!hunting && <span>Optional</span>}
          <input required={hunting} name="url" type="url" placeholder="https://" maxLength={1000} />
        </label>
        <label>
          Feedback request <span>Optional</span>
          <input name="question" placeholder="What would you like input on?" maxLength={200} />
        </label>
        <label className="file">
          <Upload />
          {file || 'Add a cover image (optional)'}
          <input
            type="file"
            accept="image/*"
            name="image"
            onChange={(e) => setFile(e.target.files[0]?.name)}
          />
        </label>
        {error && <p>{error}</p>}
        <button className="primary" disabled={busy}>
          Submit project
        </button>
      </form>
    </>
  )
}

const getPage = () =>
  Number(location.hash.match(/^#project\/(\d+)$/)?.[1]) || location.hash.slice(1)
const sorts = [
  ['Trending', Flame],
  ['Newest', Clock3],
  ['Most upvoted', ChevronUp],
]
function App() {
  const [data, setData] = useState(null)
  const [section, setSection] = useState('Discover')
  const [sort, setSort] = useState('Trending')
  const [category, setCategory] = useState('')
  const [list, setList] = useState(localStorage.view === 'list')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(getPage)
  const [comment, setComment] = useState(false)
  const [error, setError] = useState('')
  const input = useRef(null)
  const saving = useRef(false)
  const latest = useRef(0)
  async function request(values) {
    if (saving.current && !values) return
    const requestId = ++latest.current
    saving.current = !!values
    setError('')
    try {
      const response = await fetch(
        '/api',
        values
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(values),
            }
          : {},
      )
      const result = await response.json()
      if (!response.ok) throw Error(result.error)
      if (requestId === latest.current) setData(result)
      return result
    } catch (e) {
      setError(e.message || 'Unable to connect')
    } finally {
      if (requestId === latest.current) saving.current = false
    }
  }
  function navigate(value, focus = false) {
    setError('')
    setComment(focus)
    const link = value
      ? '#' + (typeof value === 'number' ? 'project/' + value : value)
      : location.pathname
    history[modal ? 'replaceState' : 'pushState']({}, '', link)
    setModal(value)
  }
  function changeSection(name) {
    if (modal) navigate('')
    setSection(name)
    setSearch('')
    setCategory('')
    setSort('Trending')
  }
  async function act(kind, target, extra) {
    const result = await request({ kind, target, ...extra })
    if (!result) return false
    if (kind === 'submit') {
      setSection('Discover')
      setSearch('')
      setCategory('')
      setSort('Newest')
      navigate(result.newId)
      window.scrollTo(0, 0)
    }
    if (kind === 'profile') navigate('')
    return true
  }
  useEffect(() => {
    request()
  }, [])
  useEffect(() => {
    const pop = () => {
      setModal(getPage())
      setComment(false)
      setError('')
    }
    const keyboard = (e) => {
      if (
        !modal &&
        ((e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) ||
          (e.key === 'k' && (e.ctrlKey || e.metaKey)))
      ) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    const refresh = () => {
      if (!document.hidden) request()
    }
    window.addEventListener('popstate', pop)
    window.addEventListener('keydown', keyboard)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('popstate', pop)
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('focus', refresh)
    }
  }, [modal])
  if (!data)
    return (
      <main className="empty">
        {error ? <button onClick={() => request()}>Try again</button> : 'Loading…'}
      </main>
    )
  const { projects, following, me } = data
  const details = projects.find((p) => p.id === modal)
  const score = (p) =>
    (p.votes + 2 * p.comments.length + 1) /
    Math.pow(12 + (Date.now() - p.created) / 3600000, 0.45)
  const visible = projects
    .filter(
      (p) =>
        (section === 'Discover' ||
          (section === 'Following' && following.includes(p.owner)) ||
          (section === 'Saved' && p.save) ||
          (section === 'My projects' && p.owner === me.id)) &&
        (!category || p.category === category) &&
        [p.title, p.description, p.name, p.category, p.maker]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'Newest'
        ? b.created - a.created
        : sort === 'Trending'
          ? score(b) - score(a)
          : b.votes - a.votes,
    )
  return (
    <>
      <header>
        <div className="wrap header-inner">
          <button
            className="wordmark"
            aria-label="wimt home"
            onClick={() => changeSection('Discover')}
          >
            wimt
            <img src="/mark.svg" alt="" />
          </button>
          <nav>
            {['Discover', 'Following', 'Saved'].map((n) => (
              <button
                aria-pressed={section === n}
                key={n}
                onClick={() => changeSection(n)}
              >
                {n}
              </button>
            ))}
          </nav>
          <div className="search">
            <Search />
            <input
              ref={input}
              type="search"
              aria-label="Search projects"
              value={search}
              placeholder="Search projects"
              onChange={(e) => setSearch(e.target.value)}
            />
            {!search && <kbd>/</kbd>}
          </div>
          <button className="primary submit" onClick={() => navigate('submit')}>
            <Plus />
            Submit<span> project</span>
          </button>
          <button aria-label="My profile" onClick={() => navigate('profile')}>
            <Avatar user={me} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          {section === 'Discover' ? (
            <div>
              <h1>
                What I made <em>today.</em>
              </h1>
              <p>Discover, share, and upvote AI side projects.</p>
            </div>
          ) : (
            <div>
              <h1>
                {section}
                <em>.</em>
              </h1>
              <p>
                {
                  {
                    Following: 'The latest projects from makers you follow.',
                    Saved: 'Your personal collection of projects.',
                    'My projects': 'Projects you’ve shared with the community.',
                  }[section]
                }
              </p>
            </div>
          )}
          <Sculpture />
        </section>
        <div className="toolbar">
          <div className="sort">
            {sorts.map(([name, Icon]) => (
              <button key={name} onClick={() => setSort(name)} aria-pressed={sort === name}>
                <Icon />
                {name}
              </button>
            ))}
          </div>
          <label className="category" data-filtered={!!category}>
            {category || 'All categories'}
            <ChevronDown />
            <select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <div className="view">
            {[LayoutGrid, List].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? 'List view' : 'Grid view'}
                aria-pressed={list === !!i}
                onClick={() => {
                  localStorage.view = i ? 'list' : 'grid'
                  setList(!!i)
                }}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
        <div className={list ? 'cards list' : 'cards'}>
          {visible.map((p) => (
            <Card key={p.id} p={p} act={act} open={navigate} />
          ))}
        </div>
        {!visible.length && (
          <div className="empty">
            <h2>
              {search || category
                ? 'No matching projects'
                : section === 'Following'
                  ? 'Follow a maker from their project to see updates here.'
                  : section === 'Saved'
                    ? 'Bookmark a project to save it here.'
                    : 'No projects yet.'}
            </h2>
            <button className="soft" onClick={() => changeSection('Discover')}>
              Explore projects
            </button>
          </div>
        )}
        <footer>
          wimt <img src="/mark.svg" alt="" /> What I made today
        </footer>
      </main>
      {modal ? (
        <Modal key={modal} close={() => navigate('')}>
          {modal === 'submit' ? (
            <Submit act={act} />
          ) : modal === 'profile' ? (
            <>
              <h2>My profile</h2>
              <p>Your profile is linked to this browser.</p>
              <form
                className="fields"
                onSubmit={(e) => {
                  e.preventDefault()
                  act('profile', null, { name: e.target.elements.displayName.value })
                }}
              >
                <label>
                  Display name
                  <input name="displayName" required defaultValue={me.name} maxLength={32} />
                </label>
                <button className="primary">Save changes</button>
                <button type="button" className="soft" onClick={() => changeSection('My projects')}>
                  <Folder /> My projects
                </button>
              </form>
            </>
          ) : details ? (
            <Details
              p={details}
              act={act}
              me={me}
              following={following.includes(details.owner)}
              comment={comment}
            />
          ) : (
            <h2>Project unavailable</h2>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </Modal>
      ) : (
        error && (
          <div className="error" role="alert">
            {error}
          </div>
        )
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
