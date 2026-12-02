package <pkg>

// Layout invariants read off the accessibility tree instead of a screenshot:
// every control reachable and named, big enough to hit, inside the window, and
// not on top of another. A screenshot answers "does it look right"; these
// answer "did the layout regress", in milliseconds and without a GPU.
//
// Copy into the project's UI package and call checkControls from one test per
// surface. Requires MyGo's tester: ui.NewTester, tt.AccessAll, tt.Find.

import (
	"math"
	"testing"

	u "github.com/egoist/mygo/ui"
)

// minTarget is the pointer floor this surface is held to. WCAG 2.2 AA asks
// 24×24 (2.5.8) with a spacing exception the overlap check below enforces; a
// desktop sheet may draw 20px switches, a phone 44. The number belongs to the
// stack profile, not to this file.
const minTarget = 20

// control reports whether a role takes input, so it needs a name, a target
// size, and room of its own.
func control(r u.Role) bool {
	switch r {
	case u.RoleButton, u.RoleToggleButton, u.RoleMenuButton,
		u.RoleCheckBox, u.RoleRadio, u.RoleSwitch, u.RoleSlider,
		u.RoleTextField, u.RoleComboBox, u.RolePopUpButton, u.RoleStepper,
		u.RoleColorWell, u.RoleDisclosure, u.RoleTab, u.RoleLink,
		u.RoleTreeItem, u.RoleMenuItem:
		return true
	}
	return false
}

func visible(r u.Rect) bool { return r.W > 0 && r.H > 0 }

func contains(outer, inner u.Rect) bool {
	return outer.X <= inner.X && outer.Y <= inner.Y &&
		outer.X+outer.W >= inner.X+inner.W && outer.Y+outer.H >= inner.Y+inner.H
}

func overlap(a, b u.Rect) float32 {
	w := math.Min(float64(a.X+a.W), float64(b.X+b.W)) - math.Max(float64(a.X), float64(b.X))
	h := math.Min(float64(a.Y+a.H), float64(b.Y+b.H)) - math.Max(float64(a.Y), float64(b.Y))
	if w <= 0 || h <= 0 {
		return 0
	}
	return float32(w * h)
}

// checkControls asserts what a user can reach: named, sized, inside the window,
// and not half-covered by another control.
func checkControls(t *testing.T, tt *u.Tester, width, height int) {
	t.Helper()
	var controls []u.AccessInfo
	smallest := float32(1e9)
	clipped := 0
	for _, a := range tt.AccessAll() {
		if !control(a.Role) {
			continue
		}
		// A name is needed even when the control is scrolled out of sight.
		if a.Name == "" {
			t.Errorf("unnamed %v at %+v", a.Role, a.Bounds)
		}
		if !visible(a.Bounds) {
			clipped++
			continue
		}
		controls = append(controls, a)

		b := a.Bounds
		if b.X < -0.5 || b.Y < -0.5 ||
			b.X+b.W > float32(width)+0.5 || b.Y+b.H > float32(height)+0.5 {
			t.Errorf("%q outside the window: %+v (window %d×%d)", a.Name, b, width, height)
		}
		if m := math.Min(float64(b.W), float64(b.H)); float32(m) < smallest {
			smallest = float32(m)
		}
		// A SearchField reports the text line's box, not the field's (34–40px
		// tall); its width is what a pointer has to reach, so only that is
		// measured here.
		if a.Role == u.RoleTextField {
			if b.W < minTarget {
				t.Errorf("%q field %.0f wide, want at least %d", a.Name, b.W, minTarget)
			}
			continue
		}
		if b.W < minTarget || b.H < minTarget {
			t.Errorf("%q target %.0f×%.0f, want at least %d×%d", a.Name, b.W, b.H, minTarget, minTarget)
		}
	}
	if smallest < 1e9 {
		t.Logf("%d controls at %d×%d, smallest %.1fpx, %d scrolled out of view",
			len(controls), width, height, smallest, clipped)
	}

	for i := range controls {
		for j := i + 1; j < len(controls); j++ {
			a, b := controls[i], controls[j]
			// One control inside another is nesting, not a collision.
			if contains(a.Bounds, b.Bounds) || contains(b.Bounds, a.Bounds) {
				continue
			}
			if overlap(a.Bounds, b.Bounds) > 1 {
				t.Errorf("%q %+v overlaps %q %+v", a.Name, a.Bounds, b.Name, b.Bounds)
			}
		}
	}
}
