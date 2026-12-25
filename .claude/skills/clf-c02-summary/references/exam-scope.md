# CLF-C02 の出題範囲と仕分けの基準

仕分けで迷ったときに読む。試験ガイドの内容は変わることがあるので、確信が持てないものはページの中で「受験前に公式の試験ガイドで確認」と書き添える。

## 分野とタスク（ページの「対応する試験範囲」に書く番号）

| 分野 | 比重 | タスク |
|---|---|---|
| 1 クラウドのコンセプト | 24% | 1.1 クラウドの利点 / 1.2 設計の原則（Well-Architected） / 1.3 移行の利点と戦略（7R、CAF） / 1.4 クラウドの経済性 |
| 2 セキュリティとコンプライアンス | 30% | 2.1 責任共有モデル / 2.2 セキュリティ・ガバナンス・コンプライアンス / 2.3 アクセス管理 / 2.4 セキュリティの情報源 |
| 3 クラウドのテクノロジーとサービス | 34% | 3.1 デプロイと運用の方法 / 3.2 グローバルインフラ / 3.3 コンピューティング / 3.4 データベース / 3.5 ネットワーク / 3.6 ストレージ / 3.7 AI・機械学習と分析 / 3.8 その他（アプリ連携、開発、エンドユーザー、IoT など） |
| 4 請求、料金、サポート | 12% | 4.1 料金モデル / 4.2 請求・予算・コスト管理 / 4.3 サポートの情報源 |

## 範囲に入れるもの（CLF-C02 範囲）

- サービスの「何をするものか」と、問題文の手がかりになる言葉（例：CDN、キャッシュ → CloudFront）
- 似たサービスとの使い分け（CloudFront と Global Accelerator、セキュリティグループとネットワーク ACL など）
- 料金の考え方（従量課金、何に料金がかかるか、無料になるもの）
- 責任共有モデルで、AWS とお客様のどちらの責任か
- ベストプラクティスの原則（最小権限、MFA、ルートユーザーを使わない、一時的な認証情報、マルチ AZ）
- 主なユースケース（具体的な技術名は省き、場面として書く）

## 範囲外に移すもの（CLF-C02 の範囲外）

元の内容は削らずに、範囲外の枠へ移す。

- **数値と実績**：拠点の数、顧客数、呼び出し回数、「○倍速くなった」などの数字（「世界中に多数」のように意味がわかれば十分）
- **導入事例**：企業名と成果
- **設定の手順と識別子**：オプトインの手順、CLI のコマンド、リージョンや AZ のコード、ARN
- **細かい仕様と上限**：キーの最大数、ボリュームのサイズの推奨、タイムアウトの値（ただし Lambda の最大15分のように、試験で問われやすい数値は範囲に残す）
- **上級の機能**：ABAC、パーミッションバウンダリー、Route Server、プレイスメントグループ、IMDSv2 など、アソシエイト以上の試験で扱う内容
- **新しい機能やプレビュー**：試験ガイドの改訂より後に出たもの（例：AWS Transform、Lambda の新しい実行形態）
- **学習リソースと SDK**：ハンズオン、Web マガジン、対応言語の一覧
- **Web サイトの Cookie 設定**：AWS のサービスとは関係ない。見出しに「（AWS のサービスとは無関係）」と付ける

## 「補足」として足してよいもの

元ページにないが、その範囲を理解するために必要なもの。足したところには必ず `<span class="add">補足</span>` を付ける。

- 似たサービスとの見分け方の表
- 試験で問われやすい基本の事実（ピアリングは推移的ではない、Lambda は最大15分、インターネットから AWS への転送は無料、など）
- 試験での手がかりの一覧（「〜なら △△」の形）

確実に正しいと言えることだけを足す。名前が変わった、提供状況が変わった可能性があるものは「公式で確認」と添える。

## よく出るサービスの例（範囲に入れてよいかの目安）

- コンピューティング：EC2、Lambda、ECS、EKS、Fargate、Lightsail、Batch、Elastic Beanstalk、Outposts
- ストレージ：S3（ストレージクラス、ライフサイクル）、EBS、EFS、FSx、Storage Gateway、AWS Backup、Snow ファミリー
- データベース：RDS、Aurora、DynamoDB、ElastiCache、Redshift、Neptune、DocumentDB
- ネットワーク：VPC（サブネット、IGW、NAT、SG、NACL、エンドポイント）、Route 53、CloudFront、Global Accelerator、Direct Connect、Site-to-Site VPN、Client VPN、Transit Gateway
- セキュリティ：IAM、IAM Identity Center、Organizations（SCP）、KMS、CloudHSM、Secrets Manager、ACM、Shield、WAF、GuardDuty、Inspector、Macie、Detective、Security Hub、Config、CloudTrail、Artifact、Cognito
- 移行：MGN、DMS、SCT、DataSync、Migration Hub、CAF、7R
- 管理と監視：CloudWatch、CloudFormation、Systems Manager、Trusted Advisor、Health Dashboard、Control Tower、Compute Optimizer
- AI と分析：SageMaker AI、Bedrock、Amazon Q、Rekognition、Comprehend、Transcribe、Polly、Translate、Textract、Lex、Kendra、Athena、Kinesis、Glue、QuickSight、EMR
- 請求とサポート：Pricing Calculator、Cost Explorer、Budgets、Cost and Usage Report、コスト配分タグ、Savings Plans、RI、サポートプラン、re:Post、Marketplace、Trust & Safety
