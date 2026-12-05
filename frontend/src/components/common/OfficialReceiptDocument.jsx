import React from 'react'
import { FileCheck2, CheckCircle2, ShieldCheck } from 'lucide-react'

export function numberToWordsFR(amount) {
  const n = Math.floor(Math.abs(Number(amount) || 0))
  if (n === 0) return 'Zéro dirham'

  const unites = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf']
  const dizaines = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix']
  const particuliers = {
    11: 'onze', 12: 'douze', 13: 'treize', 14: 'quatorze', 15: 'quinze', 16: 'seize',
    71: 'soixante-et-onze', 72: 'soixante-douze', 73: 'soixante-treize', 74: 'soixante-quatorze', 75: 'soixante-quinze', 76: 'soixante-seize',
    91: 'quatre-vingt-onze', 92: 'quatre-vingt-douze', 93: 'quatre-vingt-treize', 94: 'quatre-vingt-quatorze', 95: 'quatre-vingt-quinze', 96: 'quatre-vingt-seize'
  }

  function convertCentaine(val) {
    let res = ''
    const c = Math.floor(val / 100)
    const r = val % 100

    if (c === 1) res += 'cent '
    else if (c > 1) res += unites[c] + ' cent '


    if (r in particuliers) {
      res += particuliers[r] + ' '
    } else {
      const d = Math.floor(r / 10)
      const u = r % 10
      if (d === 1 && u > 0) {
        res += particuliers[r] || (dizaines[d] + '-' + unites[u])
      } else if (d > 0) {
        if (u === 1 && d !== 8) res += dizaines[d] + '-et-un '
        else res += dizaines[d] + (u > 0 ? '-' + unites[u] : '') + ' '
      } else if (u > 0) {
        res += unites[u] + ' '
      }
    }
    return res.trim()
  }

  let text = ''
  const millions = Math.floor(n / 1000000)
  const resteMillions = n % 1000000
  const milliers = Math.floor(resteMillions / 1000)
  const unitesRestantes = resteMillions % 1000

  if (millions > 0) {
    text += (millions === 1 ? 'un million ' : convertCentaine(millions) + ' millions ')
  }
  if (milliers > 0) {
    text += (milliers === 1 ? 'mille ' : convertCentaine(milliers) + ' mille ')
  }
  if (unitesRestantes > 0 || text === '') {
    text += convertCentaine(unitesRestantes)
  }

  const capitalized = text.trim().charAt(0).toUpperCase() + text.trim().slice(1)
  return `${capitalized} dirhams marocains`
}

export function formatReceiptDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

export function extractStudentAndPayment(item) {
  if (!item) return { student: {}, payment: {} }

  const paiement = item.paiement || item
  const etudiant = paiement.etudiant || item.etudiant || {}
  const user = etudiant.user || item.user || {}

  const nom = (user.nom || etudiant.nom || item.nom || '').toUpperCase()
  const prenom = user.prenom || etudiant.prenom || item.prenom || ''
  const nomComplet = user.nom_complet || item.etudiant_nom || (nom || prenom ? `${nom} ${prenom}`.trim() : 'Étudiant')

  const matricule = etudiant.numero_etudiant || item.numero_etudiant || '-'
  const formation =
    paiement.echeance?.echeancier?.formation?.nom ||
    etudiant.formation?.nom ||
    item.formation ||
    etudiant.filiere ||
    item.filiere ||
    'Non renseignée'

  const niveau =
    paiement.echeance?.echeancier?.niveau?.nom ||
    etudiant.niveauRelation?.nom ||
    item.niveau ||
    etudiant.niveau ||
    'Non renseigné'

  const anneeScolaire =
    paiement.echeance?.echeancier?.annee_scolaire ||
    etudiant.annee_scolaire ||
    item.annee_scolaire ||
    '2026-2027'

  const email = user.email || etudiant.email || item.etudiant_email || '-'
  const telephone = etudiant.telephone || user.telephone || item.etudiant_telephone || '-'

  const recu = item.recu || (item.numero ? item : paiement.recu) || {}
  const numeroRecu = recu.numero || item.numero || item.recu_numero || `REC-${paiement.id || 'OFFICIEL'}`
  const reference = paiement.reference || paiement.reference_transaction || item.reference || '-'
  const datePaiement = paiement.date_paiement || item.date_paiement || item.date_emission || recu.date_generation || item.created_at
  const modePaiement = (paiement.mode_paiement || item.mode_paiement || 'virement').replace('_', ' ').toUpperCase()
  const montant = parseFloat(item.montant || paiement.montant || 0)

  const fraisLibelle =
    paiement.echeance?.echeancier?.fraisScolarite?.libelle ||
    item.frais_libelle ||
    paiement.frais_libelle ||
    'Frais de scolarité'

  const echeanceNum = paiement.echeance_id || item.echeance_id || 1

  return {
    student: {
      nom,
      prenom,
      nomComplet,
      matricule,
      formation,
      niveau,
      anneeScolaire,
      email,
      telephone,
    },
    payment: {
      numeroRecu,
      reference,
      datePaiement,
      modePaiement,
      montant,
      fraisLibelle,
      echeanceNum,
    },
  }
}

export default function OfficialReceiptDocument({ receiptData, printId = 'official-receipt-print-area' }) {
  const { student, payment } = extractStudentAndPayment(receiptData)

  const formatMoney = (val) =>
    new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 2,
    }).format(val || 0)

  return (
    <div
      id={printId}
      className="receipt-print-container bg-white text-neutral-900 rounded-2xl p-6 sm:p-8 border border-neutral-200 shadow-sm space-y-6 font-sans text-xs"
    >
      {/* 1. Entête du Reçu de Paiement (Sans logo d'application et sans mention d'établissement) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-neutral-900 pb-4 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-emerald-600" />
            <h2 className="font-extrabold text-base sm:text-lg tracking-tight text-neutral-900 uppercase">
              Reçu de Paiement
            </h2>
          </div>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Document justificatif de règlement
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <div className="inline-block px-3 py-1 rounded-md text-xs font-mono font-bold bg-neutral-100 text-neutral-900 border border-neutral-300">
            N° {payment.numeroRecu}
          </div>
          <p className="text-[11px] text-neutral-600 mt-1">
            Date : <span className="font-semibold text-neutral-800">{formatReceiptDate(payment.datePaiement)}</span>
          </p>
        </div>
      </div>

      {/* 2. Informations de l'Étudiant & Détails du Versement */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Cadre Bénéficiaire (Étudiant) */}
        <div className="p-4 rounded-xl border border-neutral-300 bg-neutral-50/60 space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block border-b border-neutral-200 pb-1">
            Bénéficiaire (Étudiant)
          </span>
          <div className="space-y-1 pt-0.5">
            <p className="font-bold text-sm text-neutral-900 tracking-tight">
              {student.nomComplet}
            </p>
            <p className="text-[11px] text-neutral-700 font-mono">
              <span className="text-neutral-500 font-sans">Matricule : </span>
              <span className="font-bold">{student.matricule}</span>
            </p>
            <p className="text-[11px] text-neutral-700">
              <span className="text-neutral-500">Formation : </span>
              <span className="font-semibold">{student.formation}</span>
            </p>
            <p className="text-[11px] text-neutral-700">
              <span className="text-neutral-500">Niveau : </span>
              <span className="font-semibold">{student.niveau}</span>
            </p>
            <p className="text-[11px] text-neutral-700">
              <span className="text-neutral-500">Année scolaire : </span>
              <span className="font-mono font-medium">{student.anneeScolaire}</span>
            </p>
            {student.email && student.email !== '-' && (
              <p className="text-[10px] text-neutral-500 truncate">
                Email : {student.email}
              </p>
            )}
          </div>
        </div>

        {/* Cadre Détails du Paiement */}
        <div className="p-4 rounded-xl border border-neutral-300 bg-neutral-50/60 space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block border-b border-neutral-200 pb-1">
            Détails de la Transaction
          </span>
          <div className="space-y-1.5 pt-0.5">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-neutral-500">Réf. Paiement :</span>
              <span className="font-mono font-bold text-neutral-900">{payment.reference}</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-neutral-500">Date d'encaissement :</span>
              <span className="font-semibold text-neutral-800">{formatReceiptDate(payment.datePaiement)}</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-neutral-500">Mode de règlement :</span>
              <span className="font-semibold text-neutral-900 uppercase">{payment.modePaiement}</span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-neutral-500">Statut de validation :</span>
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] border border-emerald-200">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                Validé & Encaissé
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-neutral-500">Objet :</span>
              <span className="font-medium text-neutral-800">{payment.fraisLibelle}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Tableau de ventilation du règlement */}
      <div className="rounded-xl border border-neutral-300 overflow-hidden">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-neutral-100 border-b border-neutral-300 text-neutral-700 font-bold uppercase tracking-wider text-[10px]">
              <th className="py-2.5 px-4 text-left">Désignation des frais réglés</th>
              <th className="py-2.5 px-4 text-center">Niveau académique</th>
              <th className="py-2.5 px-4 text-center">Mode de paiement</th>
              <th className="py-2.5 px-4 text-right">Montant Réglé (MAD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            <tr>
              <td className="py-3 px-4">
                <div className="font-bold text-neutral-900 text-xs">
                  {payment.fraisLibelle}
                </div>
                <div className="text-[10px] text-neutral-500 mt-0.5">
                  Formation : {student.formation} &bull; Échéance #{payment.echeanceNum}
                </div>
              </td>
              <td className="py-3 px-4 text-center font-medium text-neutral-700">
                {student.niveau}
              </td>
              <td className="py-3 px-4 text-center font-semibold text-neutral-800 uppercase text-[11px]">
                {payment.modePaiement}
              </td>
              <td className="py-3 px-4 text-right font-black text-sm text-emerald-700">
                {formatMoney(payment.montant)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 4. Montant en toutes lettres & Total encaissé */}
      <div className="p-3.5 rounded-xl bg-neutral-100 border border-neutral-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
            Arrêté le présent reçu à la somme de :
          </span>
          <p className="text-xs font-bold text-neutral-900 italic mt-0.5">
            {numberToWordsFR(payment.montant)}
          </p>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
            Montant Total Réglé
          </span>
          <span className="text-lg font-black text-emerald-700">
            {formatMoney(payment.montant)}
          </span>
        </div>
      </div>

      {/* 5. Emplacement pour le Cachet & Signature */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-200">
        <div className="space-y-2 text-[11px] text-neutral-500 self-center">
          <div className="flex items-center gap-1.5 font-bold text-neutral-800 uppercase tracking-wider text-[10px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Paiement Validé & Encaissé</span>
          </div>
          <p className="leading-relaxed">
            Le présent reçu certifie l'encaissement de la somme susmentionnée pour l'étudiant désigné.
          </p>
        </div>

        {/* Emplacement du Cachet & Signature */}
        <div className="border-2 border-dashed border-neutral-300 rounded-xl p-4 bg-neutral-50/80 text-center min-h-[130px] flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-800 block">
            Cachet & Signature
          </span>

          <div className="py-5 text-[10px] text-neutral-400 italic select-none">
            [ Emplacement réservé au cachet ]
          </div>

          <div className="border-t border-neutral-200 pt-1 text-[10px] text-neutral-500 flex justify-between px-2">
            <span>Date : {formatReceiptDate(payment.datePaiement)}</span>
            <span>Signature</span>
          </div>
        </div>
      </div>
    </div>
  )
}
