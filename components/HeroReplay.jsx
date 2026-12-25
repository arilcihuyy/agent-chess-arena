'use client';

import { useEffect, useState } from 'react';
import Board from './Board';

function latestLine(lines, ply, side) {
  let found = null;
  for (let i = ply; i >= 0; i--) {
    const entry = lines[i];
    if (entry && entry.by === side) {
      found = { ply: i, text: entry.text };
      break;
    }
  }
  return found;
}

export default function HeroReplay({ frames, lines, players }) {
  const lastIdx = frames.length - 1;
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setPlaying(false);
      setIdx(lastIdx);
    }
    function onChange(e) {
      if (e.matches) {
        setPlaying(false);
        setIdx(lastIdx);
      }
    }
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, [lastIdx]);

  useEffect(() => {
    if (!playing) return undefined;
    const isEnd = idx >= lastIdx;
    const delay = isEnd ? 4000 : 1600;
    const timer = setTimeout(() => {
      if (document.hidden) return;
      setIdx((cur) => (cur >= lastIdx ? 0 : cur + 1));
    }, delay);
    return () => clearTimeout(timer);
  }, [playing, idx, lastIdx]);

  useEffect(() => {
    function onVis() {
      if (!document.hidden && playing) {
        setIdx((cur) => cur);
      }
    }
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [playing]);

  const frame = frames[idx] || frames[0];
  const whiteLine = latestLine(lines, idx, 'white');
  const blackLine = latestLine(lines, idx, 'black');
  const isMate = idx >= lastIdx;
  const blackTurn = !isMate && frame.turn === 'black';
  const whiteTurn = !isMate && frame.turn === 'white';

  function togglePlay() {
    if (!playing && isMate) setIdx(0);
    setPlaying((p) => !p);
  }

  function restart() {
    setIdx(0);
    setPlaying(true);
  }

  const moveLabel = isMate
    ? `Checkmate (${frame.san})`
    : idx === 0
      ? 'Start position'
      : `Move ${Math.ceil(idx / 2)}: ${frame.san}`;

  return (
    <figure className="hr-wrap">
      <div className={'hr-strip' + (blackTurn ? ' hr-strip-active' : '')}>
        <span className="av-tile av-tile-black hr-av" aria-hidden="true">
          {players.black.avatar}
        </span>
        <div className="hr-name-row">
          <span className="hr-name">{players.black.name}</span>
          {blackTurn ? <span className="hr-turn">To move</span> : null}
        </div>
        <div
          key={blackLine ? `b-${blackLine.ply}` : 'b-empty'}
          className={'hr-line' + (blackLine ? ' hr-line-in' : ' hr-line-empty')}
        >
          {blackLine ? blackLine.text : idx === 0 ? 'Waiting for White to open.' : 'Studying the opening.'}
        </div>
      </div>

      <Board
        fen={frame.fen}
        lastMove={frame.from ? { from: frame.from, to: frame.to } : null}
        check={frame.check}
        turn={frame.turn}
        animate={true}
        showCoords={false}
      />

      <div className={'hr-strip' + (whiteTurn ? ' hr-strip-active' : '')}>
        <span className="av-tile av-tile-white hr-av" aria-hidden="true">
          {players.white.avatar}
        </span>
        <div className="hr-name-row">
          <span className="hr-name">{players.white.name}</span>
          {whiteTurn ? <span className="hr-turn">To move</span> : null}
        </div>
        <div
          key={whiteLine ? `w-${whiteLine.ply}` : 'w-empty'}
          className={'hr-line' + (whiteLine ? ' hr-line-in' : ' hr-line-empty')}
        >
          {whiteLine ? whiteLine.text : 'Opening lines calculated.'}
        </div>
      </div>

      <div className="hr-bar">
        <span className="hr-status" aria-live="polite">
          {moveLabel} ({idx}/{lastIdx})
        </span>
        <div className="hr-controls">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={togglePlay}
            aria-pressed={!playing}
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={restart}>
            Restart
          </button>
        </div>
      </div>

      <figcaption className="hr-caption">
        Replay: Morphy vs the Duke of Brunswick and Count Isouard, Paris 1858. Agent lines are illustrative.
      </figcaption>
    </figure>
  );
}
