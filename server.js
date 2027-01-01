import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { makers, samples, replies } from './seed.js'
import { categories } from './categories.js'

export function createApi(file) {
  const db = new DatabaseSync(file)
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  const get = (sql, ...args) => db.prepare(sql).get(...args)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT, avatar INTEGER, session TEXT UNIQUE);
    CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, owner INTEGER, title TEXT, description TEXT, category TEXT, url TEXT, question TEXT, created INTEGER, demo INTEGER, votes INTEGER, image TEXT);
    CREATE TABLE IF NOT EXISTS credits(project INTEGER PRIMARY KEY,maker TEXT);
    CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY, project INTEGER, owner INTEGER, body TEXT, created INTEGER);
    CREATE TABLE IF NOT EXISTS actions(owner INTEGER, kind TEXT, target INTEGER, PRIMARY KEY(owner,kind,target));
  `)
  if (process.env.WIMT_DEMO !== '0' && !get('SELECT id FROM users LIMIT 1')) {
    db.exec('BEGIN')
    for (const maker of makers) run('INSERT INTO users(name,avatar) VALUES(?,?)', ...maker)
    samples.forEach(([title, desc, cat, votes, hours, question], i) => {
      const time = Date.now() - hours * 3600000
      run(
        'INSERT INTO projects VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        i + 1,
        i + 1,
        title,
        desc,
        cat,
        '',
        question,
        time,
        i + 1,
        votes,
        '',
      )
      replies[i].forEach((body, j) =>
        run(
          'INSERT INTO comments(project,owner,body,created) VALUES(?,?,?,?)',
          i + 1,
          ((i + j + 1) % makers.length) + 1,
          body,
          time + 120000 * (j + 1),
        ),
      )
    })
    db.exec('COMMIT')
  }

  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json')
    const send = (value) => res.end(JSON.stringify(value))
    try {
      const session = req.headers.cookie?.match(/(?:^|; *)wimt=([a-f0-9-]+)/)?.[1]
      let me = get('SELECT id,name,avatar FROM users WHERE session=?', session || '')
      if (!me && req.method === 'GET') {
        const token = randomUUID()
        const name = 'Maker ' + token.slice(0, 5).toUpperCase()
        const { lastInsertRowid } = run(
          'INSERT INTO users(name,avatar,session) VALUES(?,?,?)',
          name,
          60,
          token,
        )
        me = { id: lastInsertRowid, name, avatar: 60 }
        res.setHeader(
          'Set-Cookie',
          'wimt=' + token + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000',
        )
      }
      if (!me) throw Error('Refresh to start a new session.')
      const cover = req.url.match(/^\/cover\/(\d+)$/)
      if (cover && req.method === 'GET') {
        const row = get('SELECT image FROM projects WHERE id=?', Number(cover[1]))
        if (!row?.image) {
          res.statusCode = 404
          return res.end()
        }
        res.setHeader('Content-Type', 'image/jpeg')
        res.setHeader('Cache-Control', 'private, max-age=86400')
        res.setHeader('X-Content-Type-Options', 'nosniff')
        return res.end(Buffer.from(row.image.split(',')[1], 'base64'))
      }
      let newId
      if (req.method === 'POST') {
        if (
          req.headers['content-type'] !== 'application/json' ||
          req.headers['sec-fetch-site'] === 'cross-site'
        )
          throw Error('Invalid request')
        let data = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          data += chunk
          if (data.length > 900000) throw Error('Image too large')
        }
        const input = JSON.parse(data)
        function field(key, max, optional = false) {
          const value = typeof input[key] === 'string' ? input[key].trim() : ''
          if (value.length > max || (!optional && !value)) throw Error('Please check ' + key)
          return value
        }
        const { kind, target } = input
        if (kind === 'profile') {
          me.name = field('name', 32)
          run('UPDATE users SET name=? WHERE id=?', me.name, me.id)
        } else if (kind === 'submit') {
          const { category } = input
          if (!categories.includes(category)) throw Error('Choose a category')
          const maker = field('maker', 60, true)
          const url = field('url', 1000, !maker)
          if (url && (!/^https?:\/\//i.test(url) || !URL.canParse(url)))
            throw Error('Enter an http or https URL')
          const image = field('image', 850000, true)
          if (image && !/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(image))
            throw Error('Invalid image')
          newId = run(
            'INSERT INTO projects VALUES(NULL,?,?,?,?,?,?,?,0,0,?)',
            me.id,
            field('title', 48),
            field('description', 140),
            category,
            url,
            field('question', 200, true),
            Date.now(),
            image,
          ).lastInsertRowid
          if (maker) run('INSERT INTO credits VALUES(?,?)', newId, maker)
        } else {
          const table = kind === 'follow' ? 'users' : 'projects'
          if (!Number.isInteger(target) || !get('SELECT id FROM ' + table + ' WHERE id=?', target))
            throw Error('Item unavailable')
          if (kind === 'comment')
            run(
              'INSERT INTO comments(project,owner,body,created) VALUES(?,?,?,?)',
              target,
              me.id,
              field('body', 1000),
              Date.now(),
            )
          else if (['vote', 'save', 'follow'].includes(kind)) {
            if (kind === 'follow' && target === me.id) throw Error('Cannot follow yourself')
            if (
              !run('DELETE FROM actions WHERE owner=? AND kind=? AND target=?', me.id, kind, target)
                .changes
            )
              run('INSERT INTO actions VALUES(?,?,?)', me.id, kind, target)
          } else throw Error('Invalid action')
        }
      } else if (req.method !== 'GET') throw Error('Invalid request')
      const projects =
        all(`SELECT projects.id,owner,title,description,category,url,question,created,demo,votes,
        CASE WHEN image!='' THEN '/api/cover/'||projects.id ELSE '' END AS image,name,avatar,maker
        FROM projects JOIN users ON owner=users.id LEFT JOIN credits ON project=projects.id ORDER BY projects.id DESC`)
      const comments = all(
        'SELECT comments.*,name,avatar FROM comments JOIN users ON owner=users.id ORDER BY comments.id DESC',
      )
      const actions = all(
        'SELECT kind,target,count(*) AS total,max(owner=?) AS active FROM actions GROUP BY kind,target',
        me.id,
      )
      for (const p of projects) {
        p.comments = comments.filter((c) => c.project === p.id)
        for (const a of actions) {
          if (a.target !== p.id || (a.kind !== 'vote' && a.kind !== 'save')) continue
          p[a.kind] = !!a.active
          if (a.kind === 'vote') p.votes += a.total
        }
      }
      send({
        me,
        projects,
        newId,
        following: actions.filter((a) => a.kind === 'follow' && a.active).map((a) => a.target),
      })
    } catch (error) {
      res.statusCode = 400
      send({ error: error.code ? 'Could not save your changes.' : error.message })
    }
  }
}
