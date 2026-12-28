package com.appletto.subtrack

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.google.android.play.core.appupdate.AppUpdateInfo
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.model.ActivityResult.RESULT_IN_APP_UPDATE_FAILED
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.UpdateAvailability
import com.google.android.play.core.review.ReviewManagerFactory

/**
 * Google Play's own update and rating windows. They only work in an app that was installed from
 * Google Play. Everywhere else there is never an update, and the rating window does not open.
 */
class PlayStoreModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  private val updates by lazy { AppUpdateManagerFactory.create(context) }
  private val fullScreen = AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build()

  override fun getName() = NAME

  override fun getConstants(): Map<String, Any> =
      mapOf("versionName" to BuildConfig.VERSION_NAME, "versionCode" to BuildConfig.VERSION_CODE)

  /** An update that was started and then left also counts, so the user can finish it. */
  private fun canUpdate(info: AppUpdateInfo) =
      when (info.updateAvailability()) {
        UpdateAvailability.UPDATE_AVAILABLE -> info.isUpdateTypeAllowed(fullScreen)
        UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS -> true
        else -> false
      }

  /** False when Google Play cannot be asked, for example offline: the app must still open. */
  @ReactMethod
  fun hasUpdate(promise: Promise) {
    updates.appUpdateInfo
        .addOnSuccessListener { promise.resolve(canUpdate(it)) }
        .addOnFailureListener { promise.resolve(false) }
  }

  /**
   * Opens Google Play's full-screen update, which restarts the app when it is done. Resolves with
   * false when it could not open. An update info works once, so each try asks for a new one.
   */
  @ReactMethod
  fun startUpdate(promise: Promise) {
    updates.appUpdateInfo
        .addOnSuccessListener { info ->
          val activity = context.currentActivity
          if (activity == null || !canUpdate(info)) {
            promise.resolve(false)
          } else {
            updates
                .startUpdateFlow(info, activity, fullScreen)
                .addOnSuccessListener { promise.resolve(it != RESULT_IN_APP_UPDATE_FAILED) }
                .addOnFailureListener { promise.resolve(false) }
          }
        }
        .addOnFailureListener { promise.resolve(false) }
  }

  /**
   * Asks Google Play to show its rating window. Google decides whether it opens, and never says
   * whether it did or what the user answered.
   */
  @ReactMethod
  fun askForRating() {
    val reviews = ReviewManagerFactory.create(context)
    reviews.requestReviewFlow().addOnSuccessListener { info ->
      context.currentActivity?.let { reviews.launchReviewFlow(it, info) }
    }
  }

  companion object {
    const val NAME = "PlayStore"
  }
}

class PlayStorePackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == PlayStoreModule.NAME) PlayStoreModule(reactContext) else null

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    mapOf(
        PlayStoreModule.NAME to
            ReactModuleInfo(
                PlayStoreModule.NAME,
                PlayStoreModule.NAME,
                canOverrideExistingModule = false,
                needsEagerInit = false,
                isCxxModule = false,
                isTurboModule = false,
            )
    )
  }
}
