resource "google_project_service" "firebase" {
  service            = "firebase.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "firebase_hosting" {
  service            = "firebasehosting.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "identity_toolkit" {
  service            = "identitytoolkit.googleapis.com"
  disable_on_destroy = false
}

resource "google_firebase_project" "default" {
  provider = google-beta
  project  = var.project_id

  depends_on = [google_project_service.firebase]
}

resource "google_firebase_hosting_site" "default" {
  provider = google-beta
  project  = var.project_id
  site_id  = var.project_id

  depends_on = [
    google_firebase_project.default,
    google_project_service.firebase_hosting,
  ]
}

resource "google_firebase_web_app" "default" {
  provider     = google-beta
  project      = var.project_id
  display_name = "Pipal PWA"

  depends_on = [google_firebase_project.default]
}

data "google_firebase_web_app_config" "default" {
  provider   = google-beta
  web_app_id = google_firebase_web_app.default.app_id
}

resource "google_project_service" "secret_manager" {
  service            = "secretmanager.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "run" {
  service            = "run.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "artifact_registry" {
  service            = "artifactregistry.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "cloud_build" {
  service            = "cloudbuild.googleapis.com"
  disable_on_destroy = false
}

resource "google_service_account" "spotify_runner" {
  project      = var.project_id
  account_id   = "spotify-runner"
  display_name = "Spotify Cloud Run"
}

resource "google_secret_manager_secret_iam_member" "spotify_runner_client_id" {
  project   = var.project_id
  secret_id = "spotify-client-id"
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.spotify_runner.email}"
}

resource "google_secret_manager_secret_iam_member" "spotify_runner_client_secret" {
  project   = var.project_id
  secret_id = "spotify-client-secret"
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.spotify_runner.email}"
}

resource "google_project_service" "firestore" {
  service            = "firestore.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "firebaserules" {
  service            = "firebaserules.googleapis.com"
  disable_on_destroy = false
}

resource "google_firestore_database" "default" {
  project     = var.project_id
  name        = "(default)"
  location_id = "eur3"
  type        = "FIRESTORE_NATIVE"

  depends_on = [google_project_service.firestore]
}

resource "google_firebaserules_ruleset" "firestore" {
  provider = google-beta
  project  = var.project_id

  source {
    files {
      name    = "firestore.rules"
      content = <<-EOT
        rules_version = '2';
        service cloud.firestore {
          match /databases/{database}/documents {
            match /secrets/{document} {
              allow read, write: if request.auth != null
                && request.auth.token.email in [
                  'jonatan.wulcan@gmail.com',
                  'karin.wulcan@gmail.com'
                ];
            }
            match /configuration/{document} {
              allow read;
              allow write: if request.auth != null
                && request.auth.token.email in [
                  'jonatan.wulcan@gmail.com',
                  'karin.wulcan@gmail.com'
                ];
            }
          }
        }
      EOT
    }
  }

  depends_on = [google_firestore_database.default]
}

resource "google_firebaserules_release" "firestore" {
  provider     = google-beta
  name         = "cloud.firestore"
  ruleset_name = google_firebaserules_ruleset.firestore.name
  project      = var.project_id
}

resource "google_service_account" "pi" {
  project      = var.project_id
  account_id   = "pipal-pi"
  display_name = "Pi Pal device"
}

resource "google_project_iam_member" "pi_firestore_viewer" {
  project = var.project_id
  role    = "roles/datastore.viewer"
  member  = "serviceAccount:${google_service_account.pi.email}"
}

resource "google_service_account_key" "pi" {
  service_account_id = google_service_account.pi.name
}

output "pi_service_account_key" {
  value     = google_service_account_key.pi.private_key
  sensitive = true
}

output "hosting_url" {
  value = google_firebase_hosting_site.default.default_url
}

output "firebase_config" {
  value = {
    api_key            = data.google_firebase_web_app_config.default.api_key
    auth_domain        = data.google_firebase_web_app_config.default.auth_domain
    project_id         = var.project_id
    app_id             = google_firebase_web_app.default.app_id
    messaging_sender_id = data.google_firebase_web_app_config.default.messaging_sender_id
  }
}
