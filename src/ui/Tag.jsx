import s from './ui.module.css'
import { civName } from '../lib/staff.js'

export const StaffTag = ({ role }) => (role ? <span className={`${s.tag} ${role === 'Owner' ? s.owner : ''}`}>{role}</span> : null)
export const Lvl = ({ level }) => <span className={`${s.lvl} ${s['l' + level] || ''}`}>{civName(level)}</span>
