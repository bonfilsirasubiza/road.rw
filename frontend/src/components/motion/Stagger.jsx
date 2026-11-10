import { Children, cloneElement } from 'react'
import Reveal from './Reveal'

export function StaggerItem({ children, index = 0, delayStep = 60, className = '' }) {
  return (
    <Reveal dir="up" delay={index * delayStep} className={className}>
      {children}
    </Reveal>
  )
}

export default function Stagger({ children, as: Tag = 'div', delayStep = 60, className = '' }) {
  const items = Children.toArray(children)
  return (
    <Tag className={className}>
      {items.map((child, idx) =>
        cloneElement(child, { key: idx, index: idx, delayStep })
      )}
    </Tag>
  )
}
