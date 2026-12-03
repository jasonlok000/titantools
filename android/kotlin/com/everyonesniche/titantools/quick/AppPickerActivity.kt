package com.everyonesniche.titantools.quick

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.Drawable
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.widget.BaseAdapter
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ListView
import android.widget.TextView
import com.everyonesniche.titantools.core.Prefs
import com.everyonesniche.titantools.core.Status
import java.util.concurrent.Executors

/**
 * Hold a key's "Open an app" (step 1 of 2): your apps with their icons, a search box on top, then A to Z under letter headers,
 * with one # group at the end. The pick is saved as [Prefs.APP_PICKED] ("app:<package>") for the Hold a key screens to take to
 * step 2, or, with [EXTRA_CHANGE], to a shortcut's page for its "Change app". No "used most": it would need Usage access, one
 * more permission. Its header looks like the Ink screens': an orange title, the ← at the top right, below the status bar.
 */
class AppPickerActivity : Activity() {
    private data class App(val packageName: String, val label: String, val icon: Drawable)

    private val work = Executors.newSingleThreadExecutor()
    private var apps: List<App> = emptyList()
    private var rows: List<Any> = emptyList()
    private lateinit var adapter: BaseAdapter
    private lateinit var status: TextView

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        window.decorView.setBackgroundColor(Color.BLACK)
        val search = EditText(this).apply {
            hint = "Search your apps"
            setTextColor(CREAM)
            setHintTextColor(MUTED)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            isSingleLine = true
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
                override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
                override fun afterTextChanged(s: Editable?) = show(s?.toString().orEmpty())
            })
        }
        status = text("Loading your apps…", 16f, MUTED)
        adapter = object : BaseAdapter() {
            override fun getCount() = rows.size
            override fun getItem(position: Int) = rows[position]
            override fun getItemId(position: Int) = position.toLong()
            override fun getViewTypeCount() = 2
            override fun getItemViewType(position: Int) = if (rows[position] is String) 0 else 1
            override fun isEnabled(position: Int) = rows[position] is App
            override fun getView(position: Int, convertView: View?, parent: ViewGroup?): View {
                val row = rows[position]
                return if (row is String) header(row) else appRow(row as App)
            }
        }
        val list = ListView(this).apply {
            divider = null
            this.adapter = this@AppPickerActivity.adapter
            setOnItemClickListener { _, _, position, _ -> (rows[position] as? App)?.let { pick(it) } }
        }
        val arrow = text("←", 26f, CREAM).apply {
            contentDescription = "Back"
            gravity = Gravity.CENTER
            setPadding(dp(12f), 0, 0, 0)
            setOnClickListener { finish() }
        }
        val titleRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            addView(text("Which app?", 26f, ORANGE), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            addView(arrow, LinearLayout.LayoutParams(dp(48f), dp(48f)))
        }
        val change = intent.getBooleanExtra(EXTRA_CHANGE, false)
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(24f), dp(16f), dp(24f), 0)
            addView(titleRow)
            addView(text(if (change) "Your key stays the same." else "Step 1 of 2", 14f, MUTED).apply { setPadding(0, 0, 0, dp(6f)) })
            addView(search)
            addView(status)
            addView(list, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        }
        // Android draws the app edge to edge: the header starts below the status bar (and a camera cutout), the list ends above
        // the navigation bar.
        content.setOnApplyWindowInsetsListener { view, insets ->
            val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
            view.setPadding(dp(24f) + bars.left, bars.top + dp(16f), dp(24f) + bars.right, bars.bottom)
            insets
        }
        setContentView(content)
        work.execute {
            val loaded = launchable(this).map { (pkg, label) ->
                App(pkg, label, try { packageManager.getApplicationIcon(pkg) } catch (error: Exception) { packageManager.defaultActivityIcon })
            }
            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread
                apps = loaded
                show(search.text.toString())
            }
        }
    }

    /** The list for [query]: matching apps, A to Z, each letter under its header. */
    private fun show(query: String) {
        val wanted = query.trim()
        val matching = apps.filter { wanted.isEmpty() || it.label.contains(wanted, ignoreCase = true) }
        val next = mutableListOf<Any>()
        var letter: String? = null
        for (app in matching) {
            val first = AppLetters.letterOf(app.label)
            if (first != letter) { next += first; letter = first }
            next += app
        }
        rows = next
        status.visibility = if (apps.isNotEmpty() && matching.isNotEmpty()) View.GONE else View.VISIBLE
        if (apps.isNotEmpty() && matching.isEmpty()) status.text = "No app has that name."
        adapter.notifyDataSetChanged()
    }

    private fun pick(app: App) {
        Prefs.of(this).edit().putString(Prefs.APP_PICKED, "app:${app.packageName}").commit()
        Status.changed()
        finish()
    }

    private fun dp(value: Float) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, resources.displayMetrics).toInt()

    private fun text(value: String, size: Float, colour: Int) = TextView(this).apply {
        text = value
        setTextColor(colour)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
        setPadding(0, dp(6f), 0, dp(6f))
    }

    private fun header(letter: String) = text(letter, 14f, ORANGE).apply { setPadding(0, dp(16f), 0, dp(4f)) }

    private fun appRow(app: App) = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        setPadding(0, dp(8f), 0, dp(8f))
        addView(ImageView(this@AppPickerActivity).apply { setImageDrawable(app.icon) }, LinearLayout.LayoutParams(dp(40f), dp(40f)))
        addView(text(app.label, 18f, CREAM).apply { setPadding(dp(14f), 0, 0, 0) })
    }

    override fun onDestroy() {
        work.shutdownNow()
        super.onDestroy()
    }

    companion object {
        private val ORANGE = Color.parseColor("#EF804E")
        private val CREAM = Color.parseColor("#FFF1E6")
        private val MUTED = Color.parseColor("#99918A")

        /** True for a shortcut's "Change app": the list says the key stays, not "Step 1 of 2". */
        const val EXTRA_CHANGE = "change"

        /** Every launchable app but TitanTools, by label, A to Z, then the # apps: (package, label). */
        fun launchable(context: Context): List<Pair<String, String>> {
            val pm = context.packageManager
            val apps = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
                .map { it.activityInfo.packageName to it.loadLabel(pm).toString() }
                .filter { it.first != context.packageName }
                .distinctBy { it.first }
            return AppLetters.sorted(apps) { it.second }
        }
    }
}
