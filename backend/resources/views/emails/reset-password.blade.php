<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Réinitialisation du mot de passe - Nexoria</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f4f4f5;
            color: #18181b;
            margin: 0;
            padding: 24px;
        }
        .container {
            max-width: 580px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            border: 1px solid #e4e4e7;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }
        .header {
            background: #09090b;
            color: #ffffff;
            padding: 32px 24px;
            text-align: center;
        }
        .logo-title {
            font-size: 26px;
            font-weight: 800;
            letter-spacing: -0.5px;
            margin: 0;
        }
        .sub-header {
            font-size: 13px;
            color: #a1a1aa;
            margin-top: 6px;
        }
        .content {
            padding: 32px 28px;
            font-size: 14px;
            line-height: 1.6;
        }
        .greeting {
            font-size: 17px;
            font-weight: 700;
            color: #09090b;
            margin-bottom: 12px;
        }
        .cta-container {
            text-align: center;
            margin: 30px 0 24px;
        }
        .btn-reset {
            background-color: #09090b;
            color: #ffffff !important;
            padding: 13px 32px;
            text-decoration: none;
            font-size: 14px;
            font-weight: 600;
            border-radius: 10px;
            display: inline-block;
        }
        .alert-security {
            background-color: #fffbeb;
            border: 1px solid #fef3c7;
            border-left: 4px solid #f59e0b;
            border-radius: 8px;
            padding: 14px 16px;
            font-size: 13px;
            color: #92400e;
            margin: 20px 0;
        }
        .footer {
            border-top: 1px solid #f4f4f5;
            padding: 20px 28px;
            font-size: 11px;
            color: #71717a;
            text-align: center;
            background-color: #fafafa;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 class="logo-title">Nexoria</h1>
            <div class="sub-header">Sécurité du compte &bull; Gestion de la Scolarité</div>
        </div>

        <div class="content">
            <div class="greeting">Bonjour {{ $user->prenom }} {{ $user->nom }},</div>
            <p>
                Nous avons reçu une demande de réinitialisation du mot de passe pour votre compte
                <strong>Nexoria</strong> (<code>{{ $user->email }}</code>).
            </p>
            <p>
                Cliquez sur le bouton ci-dessous pour définir un nouveau mot de passe :
            </p>

            <div class="cta-container">
                <a href="{{ $resetUrl }}" class="btn-reset" target="_blank">Réinitialiser mon mot de passe</a>
            </div>

            <div class="alert-security">
                <strong>Information importante :</strong> Ce lien est valable pendant <strong>60 minutes</strong>.
                Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail en toute sécurité.
            </div>

            <p style="font-size: 12px; color: #71717a; text-align: center; margin-top: 20px;">
                Si le bouton ne fonctionne pas, copiez-collez l'adresse suivante dans votre navigateur :<br>
                <a href="{{ $resetUrl }}" style="color: #18181b; word-break: break-all;">{{ $resetUrl }}</a>
            </p>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} Nexoria - Gestion de la scolarité et des paiements. Tous droits réservés.<br>
            Cet e-mail a été envoyé automatiquement. Merci de ne pas y répondre directement.
        </div>
    </div>
</body>
</html>
