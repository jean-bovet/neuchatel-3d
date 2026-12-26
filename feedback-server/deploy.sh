#!/bin/sh
# Deploy the feedback relay and its brake to Cloud Run, then check what must hold.
#
#   feedback-server/deploy.sh          deploy both, then check
#   feedback-server/deploy.sh check    check only
#
# Needs gcloud, logged in as the owner of the project. It never opens or closes the relay's door:
# a deploy leaves public access as it was. README.md explains how to open it.
set -eu

project=neuchatel-3d-feedback
region=europe-west6
origins=${FEEDBACK_ORIGINS:-https://neuchatel-3d.ch}
# The brake compares these two names with what the budget and the alert send.
budget='Neuchatel 3D feedback'
policy='Feedback relay: too many requests'

account() { echo "$1@$project.iam.gserviceaccount.com"; }
cd "$(dirname "$0")"

deploy() {
 name=$1
 shift
 # One copy at most, built by an identity that can only build, on a base image Google keeps patched.
 gcloud run deploy "$name" --project "$project" --region "$region" --quiet \
  --build-service-account "projects/$project/serviceAccounts/$(account feedback-build)" \
  --base-image nodejs22 --automatic-updates \
  --max-instances 1 --max 1 --memory 256Mi --cpu 1 --timeout 30 "$@"
}

if [ "${1:-}" != check ]; then
 deploy feedback --source . --service-account "$(account feedback-writer)" --concurrency 8 \
  --set-env-vars "^@^FEEDBACK_BUCKET=neuchatel-3d-feedback-inbox@FEEDBACK_ORIGINS=$origins"
 deploy feedback-brake --source brake --service-account "$(account feedback-brake)" --concurrency 1 \
  --no-allow-unauthenticated \
  --set-env-vars "^@^BRAKE_SERVICE=projects/$project/locations/$region/services/feedback@BRAKE_BUDGET=$budget@BRAKE_POLICY=$policy"
fi

failed=0
check() {
 if [ "$2" = "$3" ]; then echo "ok      $1"; else
  echo "WRONG   $1: expected '$3', found '$2'"
  failed=1
 fi
}
describe() { gcloud run services describe "$1" --project "$project" --region "$region" --format "value($2)"; }
members() {
 gcloud run services get-iam-policy "$1" --project "$project" --region "$region" \
  --flatten 'bindings[].members' --format 'value(bindings.role,bindings.members)' | sort | tr '\t\n' ' ;'
}

check 'relay runs as the write-only identity' "$(describe feedback spec.template.spec.serviceAccountName)" "$(account feedback-writer)"
check 'relay: one copy at most' "$(describe feedback 'spec.template.metadata.annotations[autoscaling.knative.dev/maxScale]')" 1
check 'relay accepts the site only' "$(describe feedback 'spec.template.spec.containers[0].env[1].value')" https://neuchatel-3d.ch
check 'brake runs as the brake identity' "$(describe feedback-brake spec.template.spec.serviceAccountName)" "$(account feedback-brake)"
check 'brake: only Pub/Sub may call it' "$(members feedback-brake)" "roles/run.invoker serviceAccount:$(account feedback-push);"
check 'brake watches the relay' "$(describe feedback-brake 'spec.template.spec.containers[0].env[0].value')" "projects/$project/locations/$region/services/feedback"
# The default build identity once held Editor on the whole project.
number=$(gcloud projects describe "$project" --format 'value(projectNumber)')
check 'default identity holds no role' "$(gcloud projects get-iam-policy "$project" --flatten 'bindings[].members' \
 --filter "bindings.members:$number-compute@developer.gserviceaccount.com" --format 'value(bindings.role)' | tr '\n' ' ')" ''

case "$(members feedback)" in
*allUsers*) echo 'door    OPEN: visitors can send feedback' ;;
*) echo 'door    CLOSED: the site shows "Sending failed" (README.md: Reopening)' ;;
esac
exit $failed
