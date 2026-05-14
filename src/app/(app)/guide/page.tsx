import { BookOpen, Users, Calendar, CheckSquare, Link2, UserCog, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const sections = [
  {
    icon: Users,
    color: 'bg-blue-100 text-blue-600',
    title: '候補者管理',
    steps: [
      '「候補者管理」→「候補者を追加」で新しい候補者を登録',
      '名前・メール・応募ポジション・ステータスを入力して保存',
      '候補者名をクリックすると詳細ページが開く',
      '詳細ページでステータスを「書類選考→一次面接→…」と進めていく',
      '詳細ページでメモ・面接履歴・タスクも管理できる',
    ],
  },
  {
    icon: Calendar,
    color: 'bg-green-100 text-green-600',
    title: 'カレンダー・面接予定',
    steps: [
      '「カレンダー」→「空き枠を追加」で面接可能な時間帯を登録',
      '面接官・日付・開始〜終了時間を設定して追加',
      '候補者詳細ページの「面接履歴」→「追加」で面接を直接登録もできる',
      '日付をクリックするとその日の予定が右側に表示される',
    ],
  },
  {
    icon: Link2,
    color: 'bg-indigo-100 text-indigo-600',
    title: '候補者セルフ予約（おすすめ）',
    steps: [
      'まず「カレンダー」で面接官の空き枠を登録しておく',
      '「予約ページ設定」→「新規作成」で予約ページを作成',
      '作成されたURLをコピーして候補者にメール等で送付',
      '候補者がURLを開き、空き枠から自分で日程を選んで予約',
      '予約が入ると自動的に面接として登録される',
    ],
  },
  {
    icon: CheckSquare,
    color: 'bg-yellow-100 text-yellow-600',
    title: 'タスク管理',
    steps: [
      '「タスク」→「タスクを追加」でやることを登録',
      'タイトル・担当者・期日・優先度（高/中/低）を設定',
      '候補者に紐づけると、候補者詳細ページからも確認できる',
      'チェックマークをクリックすると完了になる',
      '期日を過ぎたタスクは赤字で表示される',
    ],
  },
  {
    icon: UserCog,
    color: 'bg-purple-100 text-purple-600',
    title: 'メンバー管理（管理者のみ）',
    steps: [
      '「メンバー管理」→「メンバーを招待」でメールアドレスと名前を入力',
      '相手のメールに招待リンクが届く',
      '招待された方はリンクをクリックしてパスワードを設定するだけ',
      '権限は「メンバー」（通常操作）と「管理者」（メンバー管理も可能）の2種類',
      '「管理者にする」ボタンで権限を変更できる',
    ],
  },
]

export default function GuidePage() {
  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">使い方ガイド</h1>
        </div>
        <p className="text-gray-500">採用スケジューラーの基本的な使い方をまとめています</p>
      </div>

      {/* 基本の流れ */}
      <Card className="mb-8 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <CardHeader>
          <CardTitle className="text-base text-blue-800">基本の流れ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 flex-wrap text-sm font-medium text-blue-700">
            {['候補者を追加', '空き枠を登録', '予約URLを送付', '候補者が日程選択', '面接を実施', 'ステータスを更新'].map((step, i, arr) => (
              <div key={step} className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white rounded-lg px-3 py-1.5 shadow-sm border border-blue-100">
                  <span className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {i + 1}
                  </span>
                  {step}
                </div>
                {i < arr.length - 1 && <ChevronRight className="w-4 h-4 text-blue-400 flex-shrink-0" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 各機能の説明 */}
      <div className="space-y-4">
        {sections.map(({ icon: Icon, color, title, steps }) => (
          <Card key={title}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                {title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2">
                {steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700">
                    <span className="w-5 h-5 bg-gray-100 text-gray-500 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6 border-gray-200 bg-gray-50">
        <CardContent className="p-4">
          <p className="text-sm text-gray-600 font-medium mb-1">困ったときは</p>
          <p className="text-sm text-gray-500">
            操作でわからないことがあれば、システム管理者（アプリを構築した担当者）にお問い合わせください。
            ほとんどの操作は画面上のボタンから直感的に行えます。
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
