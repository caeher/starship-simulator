const paths={
  rocket:'M9 14 5 13l-2-1 5-5 4 .1C15 3.9 18.2 2.6 22 2c-.4 3.6-1.8 7.2-5.2 10l.2 4-5 5-1-4zM5 16c-2 1-2 3-3 6 3-1 5-1 6-3M16.9 7a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  booster:'M9 2h6v17H9zM6 4h12M9 8h6M9 16h6M8 19h8M10 21v1M14 21v1M12 2v2',
  ship:'M12 1q-3 3-3 8v11h6V9q0-5-3-8ZM9 13l-4 5v3l4-1m6-7 4 5v3l-4-1M9 7 7 10h2m6-3 2 3h-2',
  alt:'M12 3v16m-5-11 5-5 5 5M3 21h18M3 17h3m12 0h3',
  speed:'M3 18a10 10 0 1 1 18 0M12 14l5-6M6 13h1m5-6v1m5 5h1M13.3 14a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.6 0Z',
  fuel:'M3 21V5q0-2 2-2h7q2 0 2 2v16M2 21h14M3 10h11m0 3h2q2 0 2 2v2a2 2 0 0 0 4 0V8l-4-4m1 2v3h3',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  camera:'M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  pause:'M8 5v14M16 5v14',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  help:'M8.5 8a3.5 3.5 0 1 1 5.7 2.7C12 12 12 12 12 14M12 18h.01M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  close:'M6 6l12 12M18 6 6 18',
  flame:'M12 2C11 9 4 11 6 17a7 7 0 0 0 13-3c0-3-2-5-3-7l-1 4c0-4-1-7-3-9Z'
}
export const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${paths[id]}"/></svg>`
