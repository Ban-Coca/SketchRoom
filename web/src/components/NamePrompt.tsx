import { useState } from 'react'

const SUGGESTED_NAME = `Guest ${Math.floor(100 + Math.random() * 900)}`

export default function NamePrompt({ onSubmit }: { onSubmit: (name: string) => void }) {
  const [name, setName] = useState(SUGGESTED_NAME)
  return (
    <form
      className="name-prompt"
      onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSubmit(name) }}
    >
      <h1>Join the board</h1>
      <label htmlFor="display-name">Your name</label>
      <input id="display-name" value={name} maxLength={24} autoFocus
             onChange={(e) => setName(e.target.value)} />
      <button type="submit" disabled={!name.trim()}>Continue</button>
    </form>
  )
}