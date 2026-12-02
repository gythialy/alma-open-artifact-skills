// L0 + L1 for a Compose screen: semantics and geometry, no screenshots.
// Runs on the JVM with Robolectric, or on a device with androidTest.
//
// L2 (pixels) is Paparazzi / Roborazzi, and only when the project already has
// one. L3 (AVD screenshot) never gates a merge.

package com.example.ui

import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

class SettingsLayoutTest {
    @get:Rule
    val compose = createComposeRule()

    private val labelColumn = 210.dp
    private val minTarget = 24.dp

    @Test
    fun everyControlIsReachableByName() {
        compose.setContent { SettingsScreen(Theme.Light) }

        // L0: a control with no text and no contentDescription is unreachable.
        val unnamed = compose.onAllNodes(hasClickAction())
            .fetchSemanticsNodes()
            .filter { it.config.getOrNull(androidx.compose.ui.semantics.SemanticsProperties.ContentDescription).isNullOrEmpty() &&
                it.config.getOrNull(androidx.compose.ui.semantics.SemanticsProperties.Text).isNullOrEmpty() }
        assertTrue("controls without a name: ${unnamed.map { it.id }}", unnamed.isEmpty())

        compose.onNodeWithText("应用并连接").assertIsDisplayed().assertHasClickAction()
        compose.onNodeWithText("删除").assertIsNotEnabled()
    }

    @Test
    fun labelsShareTheColumnAndTargetsAreBigEnough() {
        compose.setContent { SettingsScreen(Theme.Light) }

        val first = compose.onNodeWithTag("row:protocol").onChild().getUnclippedBoundsInRoot()
        for (tag in listOf("row:carrier", "row:address", "row:timeouts")) {
            val bounds = compose.onNodeWithTag(tag).onChild().getUnclippedBoundsInRoot()
            assertEquals("$tag label column", first.left, bounds.left)
        }

        val target = compose.onNodeWithText("应用并连接").getUnclippedBoundsInRoot()
        assertTrue("button narrower than $minTarget", target.width >= minTarget)
        assertTrue("button shorter than $minTarget", target.height >= minTarget)
    }

    @Test
    fun darkThemeKeepsTheSameStructure() {
        compose.setContent { SettingsScreen(Theme.Dark) }
        compose.onNodeWithTag("row:agent").assertIsDisplayed()
        compose.onNodeWithTag("row:agent").onChild().assertWidthIsEqualTo(labelColumn)
    }
}
