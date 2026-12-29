import { useState } from 'react'
import { PageHeader } from '../../../components/ui'
import { PlayZone } from '../../../components/games/PlayZone'
import { Scoreboard } from '../../../components/games/Scoreboard'
import '../passenger.css'

const TABS = [
  { value: 'play', label: 'Play Zone' },
  { value: 'scoreboard', label: 'Scoreboard' },
]

export default function Game() {
  const [tab, setTab] = useState('play')

  return (
    <div className="px-page">
      <PageHeader title="Game" subtitle="Offline, online or with friends" back={false} />
      <div className="segmented px-game-tabs" role="tablist" aria-label="Game sections">
        {TABS.map(({ value, label }) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'play' ? <PlayZone /> : <Scoreboard />}
    </div>
  )
}
