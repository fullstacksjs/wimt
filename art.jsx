import React from 'react'
import {
  ArrowUpRight,
  AudioLines,
  Play,
  MoreHorizontal,
  Layers,
  Mountain,
  Terminal,
  Sparkles,
  Feather,
  TrendingUp,
} from 'lucide-react'
import './art.css'

export function Sculpture() {
  return (
    <svg
      className="sculpture"
      viewBox="0 0 360 160"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      aria-hidden="true"
    >
      {Array.from({ length: 84 }, (_, i) => {
        const t = (i * Math.PI) / 42
        const x = 180 + 98 * Math.cos(t),
          y = 80 + 22 * Math.sin(t * 2) - 14 * Math.cos(t)
        const tilt = 32 * Math.sin(t + 1) + 28 * Math.cos(2 * t)
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx={30 + 14 * Math.sin(t)}
            ry={47 + 6 * Math.cos(2 * t)}
            transform={`rotate(${tilt} ${x} ${y})`}
          />
        )
      })}
    </svg>
  )
}

function Recording() {
  return (
    <div className="recorder">
      <div>
        <AudioLines />
        <b>Voicenote</b>
        <MoreHorizontal />
      </div>
      <div>
        <span className="play">
          <Play fill="currentColor" />
        </span>
        <span className="wave">
          {Array.from({ length: 64 }, (_, i) => {
            const a = i / 64
            return (
              <i
                key={i}
                style={{
                  height:
                    2 +
                    Math.abs(Math.sin(i * 42) * Math.cos(i * 0.21) + 0.4 * Math.sin(i * 0.65)) *
                      10 *
                      Math.sin(a * Math.PI) ** 0.42 +
                    'cqw',
                  opacity: a > 0.65 ? 0.23 : 1,
                }}
              />
            )
          })}
        </span>
        <small>01:24</small>
      </div>
    </div>
  )
}
function Chart() {
  return (
    <div className="finance">
      <div className="overview">
        <span>
          <TrendingUp /> Finch
        </span>
        <MoreHorizontal />
      </div>
      <div className="balance">Total balance</div>
      <div className="sum">
        $24,860.00{' '}
        <small>
          <ArrowUpRight /> 18.4%
        </small>
      </div>
      <svg viewBox="0 0 300 94" width="100%">
        <defs>
          <linearGradient id="fade" x2="0" y2="1">
            <stop stopColor="white" stopOpacity=".32" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[15, 37, 59, 81].map((y) => (
          <path key={y} stroke="#ffffff26" strokeDasharray="3,4" d={`M0 ${y}h300`} />
        ))}
        <path
          d="M0 74l7 -6 6 2 11 -12 7 3 8 -5 7 6 7 -2 6 6 12 -5 6 -9 7 1 11 -14 5 4 5 -5 11 8 9 -3 9 10 5 1 10 -7 4 2 10 -9 8 2 11 -15 5 3 6 -6 10 9 6 -2 6 6 9 -6 5 4 12 -12 6 3 10 -9 6 3 9 -12 10 6 8 -5 8 2 14 -9V100H0Z"
          fill="url(#fade)"
          stroke="white"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
function Demo({ id }) {
  switch (id) {
    case 1:
      return <Recording />
    case 2:
      return <div className="wander">Wanderly</div>
    case 3:
      return <Chart />
    case 4:
      return (
        <div className="commit">
          <Terminal />
          Commitly
        </div>
      )
    case 5:
      return (
        <div className="palette">
          {['#121212', '#454545', '#828282', '#c4c4c4', '#f2f2f2'].map((c) => (
            <i style={{ background: c }} key={c} />
          ))}
        </div>
      )
    case 6:
      return (
        <div className="flash">
          <Layers />
          Recall
        </div>
      )
    case 7:
      return <div className="wander">Daylight</div>
    case 8:
      return (
        <div className="commit">
          <Mountain />
          Trailhead
        </div>
      )
    case 9:
      return (
        <div className="commit">
          <Feather />
          Typewise
        </div>
      )
  }
}

export function Art({ project }) {
  return (
    <div className={'art cover' + project.demo} aria-hidden="true">
      {project.image ? (
        <img src={project.image} alt="" />
      ) : project.demo ? (
        <Demo id={project.demo} />
      ) : (
        <div className="custom">
          <Sparkles />
          {project.title}
        </div>
      )}
    </div>
  )
}
