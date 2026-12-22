import { Component, type ReactNode } from 'react';
import { hand, load, pack } from '../store';
/** If a screen ever crashes, the data can still be saved instead of leaving a blank page. */
export class Safety extends Component<{ children: ReactNode }, { broke: boolean; msg: string }> {
  state = { broke: false, msg: '' };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  backup = async () => { try { const d = await load(); this.setState({ msg: await hand('home-workout-rescue.json', 'application/json', pack(d)) ? 'Backup made.' : '' }); } catch { this.setState({ msg: 'Your saved data could not be read.' }); } };
  render() { return this.state.broke ? <main className="screen form"><h1>Something broke</h1><p>Your workouts are still saved on this phone. Reload first. If this keeps showing, make a backup.</p><div className="end"><p role="status">{this.state.msg}</p><button className="btn go" onClick={() => location.reload()}>Reload</button><button className="btn line" onClick={() => void this.backup()}>Make a backup</button></div></main> : this.props.children; }
}
