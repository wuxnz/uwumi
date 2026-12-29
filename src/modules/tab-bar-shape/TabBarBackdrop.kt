package com.x2004durgesh.uwumi.modules

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.view.View
import android.view.ViewTreeObserver
import android.widget.FrameLayout

/**
 * The tab bar's fill with rounded top corners, drawn just behind the bar in the tabs' container: the bar itself is
 * transparent, so past the corners is the page scrolling behind it. Not inside the bar, whose first child
 * react-native-screens casts to Material's item menu, and not its background, which react-native-screens replaces with
 * `setBackgroundColor` on every appearance update. It follows the bar's height and visibility.
 */
class TabBarBackdrop(context: Context) : View(context) {
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private var bar: View? = null

  private val follow = ViewTreeObserver.OnPreDrawListener {
    bar?.let { bar ->
      if (visibility != bar.visibility) visibility = bar.visibility
      val params = layoutParams as? FrameLayout.LayoutParams
      if (params != null && bar.height > 0 && params.height != bar.height) {
        params.height = bar.height
        layoutParams = params
      }
    }
    true
  }

  init {
    importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO
  }

  var color: Int
    get() = paint.color
    set(value) {
      paint.color = value
      invalidate()
    }

  var radius = 0f
    set(value) {
      field = value
      invalidate()
    }

  /** Tracks `bar`'s height and visibility from here on */
  fun follow(bar: View) {
    if (this.bar === bar) return
    this.bar = bar
    bar.viewTreeObserver.addOnPreDrawListener(follow)
  }

  override fun onDraw(canvas: Canvas) {
    // Taller than the view by the radius, so only the top corners round
    canvas.drawRoundRect(0f, 0f, width.toFloat(), height + radius, radius, radius, paint)
  }
}
