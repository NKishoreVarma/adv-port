// Central singleton bridge for Carter-style torn-paper Veil route transitions.
// React Router executes inside VeilCurtain's registered navigator so both
// intercepted <a> clicks and programmatic calls (CommandPalette, WheelsPress)
// go through cover -> route swap -> reveal without flash or overlapping pages.

class VeilBus {
  constructor() {
    this._navigateFn = null;
    this._state = "idle"; // "idle" | "boot" | "covering" | "covered" | "revealing"
    this._pendingTarget = null;
  }

  registerNavigator(fn) {
    this._navigateFn = fn;
  }

  get state() {
    return this._state;
  }

  get active() {
    return this._state !== "idle";
  }

  setState(next) {
    this._state = next;
  }

  navigate(to, options) {
    if (this._navigateFn) {
      this._navigateFn(to, options);
    } else if (typeof window !== "undefined") {
      window.location.assign(typeof to === "string" ? to : to.pathname || "/");
    }
  }
}

export const veilBus = new VeilBus();
