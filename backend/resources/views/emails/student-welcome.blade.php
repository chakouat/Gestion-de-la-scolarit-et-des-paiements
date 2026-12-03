<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bienvenue chez ZEN</title>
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
        .credentials-box {
            background-color: #fafafa;
            border: 1px solid #e4e4e7;
            border-radius: 12px;
            padding: 20px;
            margin: 24px 0;
        }
        .credential-row {
            margin-bottom: 12px;
        }
        .credential-row:last-child {
            margin-bottom: 0;
        }
        .label {
            font-size: 11px;
            text-transform: uppercase;
            font-weight: 700;
            color: #71717a;
            display: block;
            margin-bottom: 4px;
        }
        .value {
            font-family: 'Courier New', Courier, monospace;
            font-size: 15px;
            font-weight: 700;
            color: #09090b;
            background: #ffffff;
            border: 1px solid #d4d4d8;
            padding: 8px 12px;
            border-radius: 8px;
            display: inline-block;
        }
        .cta-container {
            text-align: center;
            margin: 32px 0 24px;
        }
        .btn-login {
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
        <!-- En-tête officiel ZEN -->
        <div class="header">
            <h1 class="logo-title">ZEN</h1>
            <div class="sub-header">Établissement d'Enseignement Supérieur &bull; Portail Étudiant</div>
        </div>

        <div class="content">
            <div class="greeting">Bonjour {{ $user->prenom }} {{ $user->nom }},</div>
            <p>
                Nous avons le plaisir de vous souhaiter la bienvenue au sein de l'établissement <strong>ZEN</strong>.
                Votre compte d'accès à l'espace étudiant a été créé avec succès par l'administration.
            </p>

            <p>
                Voici vos identifiants confidentiels pour accéder à votre espace :
            </p>

            <!-- Boîte des identifiants -->
            <div class="credentials-box">
                <div class="credential-row">
                    <span class="label">Identifiant (Username / Email) :</span>
                    <span class="value">{{ $user->email }}</span>
                </div>
                <div class="credential-row" style="margin-top: 14px;">
                    <span class="label">Mot de passe temporaire :</span>
                    <span class="value">{{ $tempPassword }}</span>
                </div>
            </div>

            <!-- Alerte sécurité obligatoire -->
            <div class="alert-security">
                <strong>Attention sécurité :</strong> Ce mot de passe est temporaire. Veuillez obligatoirement modifier votre mot de passe dès votre première connexion pour sécuriser votre espace personnel.
            </div>

            <!-- Bouton Se connecter -->
            <div class="cta-container">
                <a href="{{ $loginUrl }}" class="btn-login" target="_blank">Se connecter</a>
            </div>

            <p style="font-size: 12px; color: #71717a; text-align: center; margin-top: 20px;">
                Si le bouton ne fonctionne pas, copiez-collez l'adresse suivante dans votre navigateur :<br>
                <a href="{{ $loginUrl }}" style="color: #18181b;">{{ $loginUrl }}</a>
            </p>
        </div>

        <!-- Pied de page -->
        <div class="footer">
            &copy; {{ date('Y') }} ZEN - Gestion de la scolarité et des paiements. Tous droits réservés.<br>
            Cet email a été envoyé automatiquement par le service de scolarité. Merci de ne pas y répondre directement.
        </div>
    </div>
</body>
</html>
