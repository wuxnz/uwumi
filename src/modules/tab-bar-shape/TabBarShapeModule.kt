package com.x2004durgesh.uwumi.modules

import android.graphics.Color
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Phones: the redesign's tab bar, rounded at its top corners with the page showing past them. NativeTabs' Material bar
 * takes only a colour, so the tabs layout makes it transparent and this puts a `TabBarBackdrop` just behind it in the
 * tabs' container. Only Android's own classes: an inline module doesn't see the Material library.
 */
class TabBarShapeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TabBarShapeModule")

    AsyncFunction("round") { radius: Double, color: String ->
      val root = appContext.currentActivity?.window?.decorView ?: return@AsyncFunction false
      val bar = findBar(root) ?: return@AsyncFunction false
      val container = bar.parent as? FrameLayout ?: return@AsyncFunction false
      // Again after a theme change: the backdrop already there takes the new colour
      val backdrop = container.findViewWithTag<TabBarBackdrop>(BACKDROP_TAG)
        ?: TabBarBackdrop(container.context).also {
          it.tag = BACKDROP_TAG
          // Just below the bar: over the pages, under the bar's items
          container.addView(
            it,
            container.indexOfChild(bar),
            FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, bar.height.coerceAtLeast(1), Gravity.BOTTOM),
          )
        }
      backdrop.follow(bar)
      backdrop.radius = (radius * bar.resources.displayMetrics.density).toFloat()
      backdrop.color = Color.parseColor(color)
      true
    }.runOnQueue(Queues.MAIN)
  }

  private companion object {
    const val BACKDROP_TAG = "tab-bar-backdrop"
  }

  /** Material's bar, by its class or a class it extends (react-native-screens may subclass it) */
  private fun isBar(view: View): Boolean {
    var type: Class<*>? = view.javaClass
    while (type != null) {
      if (type.simpleName == "BottomNavigationView" || type.simpleName == "NavigationBarView") return true
      type = type.superclass
    }
    return false
  }

  private fun findBar(view: View): View? {
    if (isBar(view)) return view
    if (view is ViewGroup) {
      for (i in 0 until view.childCount) findBar(view.getChildAt(i))?.let { return it }
    }
    return null
  }
}
