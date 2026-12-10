<?php

namespace App\Mail;

use App\Models\Etudiant;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class StudentWelcomeMail extends Mailable
{
    use Queueable, SerializesModels;

    public User $user;
    public Etudiant $etudiant;
    public string $tempPassword;
    public string $loginUrl;

    /**
     * Create a new message instance.
     */
    public function __construct(User $user, Etudiant $etudiant, string $tempPassword, ?string $loginUrl = null)
    {
        $this->user = $user;
        $this->etudiant = $etudiant;
        $this->tempPassword = $tempPassword;
        $defaultLoginUrl = rtrim(config('app.frontend_url', 'http://localhost:5173'), '/') . '/?login=1&email=' . urlencode($user->email);
        $this->loginUrl = $loginUrl ?? $defaultLoginUrl;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Bienvenue sur Nexoria - Vos identifiants de connexion',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.student-welcome',
        );
    }

    /**
     * Get the attachments for the message.
     */
    public function attachments(): array
    {
        return [];
    }
}
