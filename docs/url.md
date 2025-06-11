# Frontend URL Endpoints for Aery (`app.aery.com`)

## Authentication

* `/signup`
* `/signup/verify-email`
* `/login`
    * Query Parameters: `?status=logged_out`, `?status=password_reset_success`, `?status=verification_success`, `?error=invalid_credentials`, `?error=verify_email`
* `/verify-email/:token`
* `/forgot-password`
* `/forgot-password/email-sent`
* `/reset-password/:token`

## Onboarding (First-Time Users)

* `/onboarding/start`
* `/onboarding/context`
* `/onboarding/quiz-ideas`

## Main Application & Quiz Management

* `/` (Dashboard)
    * Query Parameters: `?status=[active|draft|archived]`, `?sort=[name_asc|name_desc|date_created_asc|date_created_desc]`, `?search=[query]`, `?page=[number]`
* `/quizzes/create`
* `/quizzes/:quizId/edit`
    * Query Parameters: `?tab=[content|ai-assist|settings]`
* `/quizzes/:quizId/preview`
* `/quizzes/:quizId/analytics`

## Lead Management

* `/leads`
    * Query Parameters: `?quizId=[id]`, `?dateStart=[YYYY-MM-DD]&dateEnd=[YYYY-MM-DD]`, `?scoreMin=[value]&scoreMax=[value]`, `?sort=[date_asc|date_desc|score_asc|score_desc]`, `?page=[number]`
* `/leads/:leadId`

## Settings & Account Management

* `/settings/profile`
* `/settings/organization`
* `/settings/lead-scoring`
* `/settings/billing`
* `/settings/plans`
* `/settings/billing/top-up-credits`

## Public Quiz Interaction (Aery-Hosted)

* `/q/:quizSlug`
* `/q/:quizSlug/results` (Potentially)

## General Utility

* `/404`
* `/error`