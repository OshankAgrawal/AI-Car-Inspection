// Safety net: if any page crashes, show the error + a reset button instead of a blank screen.
import { Component } from "react";
import { clearSavedData } from "../logic/store.jsx";

export default class ErrorScreen extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }

  reset = () => { clearSavedData(); window.location.href = "/"; };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="sealed card">
        <h1>Something went wrong</h1>
        <p className="muted">{String(this.state.error.message || this.state.error)}</p>
        <button className="btn primary" onClick={this.reset}>Reset demo data & reload</button>
      </div>
    );
  }
}
