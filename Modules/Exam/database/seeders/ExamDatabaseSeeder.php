<?php

namespace Modules\Exam\Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Modules\Content\Database\Seeders\SeedData;
use Modules\Core\Database\Seeders\CoreDatabaseSeeder;
use Modules\Exam\Console\NhapDe;
use Modules\Exam\Models\ExamAttempt;
use Modules\Exam\Models\ExamTemplate;
use Symfony\Component\Console\Input\ArrayInput;
use Symfony\Component\Console\Output\NullOutput;

/** Đề thử dùng chung, cộng vài lượt thi của tài khoản học thử. */
class ExamDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Đề mẫu rút gọn cho trang Thi thử. Chạy thẳng lớp lệnh, khỏi phụ thuộc lệnh đã đăng ký hay chưa.
        $import = new NhapDe;
        $import->setLaravel(app());
        $import->run(new ArrayInput([]), new NullOutput);

        $data = SeedData::read();

        $templateIds = [];
        foreach ($data['examTemplates'] as $row) {
            $template = ExamTemplate::updateOrCreate(
                ['language' => $row['language'], 'name' => $row['name']],
                [
                    'level_code' => $row['levelCode'],
                    'sections' => $row['sections'],
                    'duration_min' => $row['durationMin'],
                    'pass_score' => $row['passScore'],
                    'total_score' => $row['totalScore'],
                ],
            );
            $templateIds[$row['id']] = $template->id;
        }

        $user = User::where('email', CoreDatabaseSeeder::DEMO_EMAIL)->first();
        if (! $user) {
            return;
        }

        foreach ($data['examAttempts'] as $row) {
            ExamAttempt::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'template_id' => $templateIds[$row['templateId']],
                    'finished_at' => $row['finishedAt'],
                ],
                [
                    'language' => $row['language'],
                    'score' => $row['score'],
                    'total_score' => $row['totalScore'],
                    'passed' => $row['passed'],
                    'by_section' => $row['bySection'],
                ],
            );
        }
    }
}
