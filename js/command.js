class BattleCommand {
    constructor(strategy, user, target, gs, ctx) {
        this.strategy = strategy;
        this.user = user;
        this.target = target;
        this.gs = gs;
        this.ctx = ctx;
        this.oldUserHp = user.hp;
        this.oldUserSp = user.sp;
        this.oldTargetHp = target.hp;
        this.oldTargetSp = target.sp;
        this.oldLog = '';
    }

    execute() {
        const turnText = document.getElementById('turn-text');
        this.oldLog = turnText ? turnText.textContent : '';
        return this.ctx.execute(this.strategy, this.user, this.target, this.gs);
    }

    undo() {
        this.user.hp = this.oldUserHp;
        this.user.sp = this.oldUserSp;
        this.target.hp = this.oldTargetHp;
        this.target.sp = this.oldTargetSp;
        const turnText = document.getElementById('turn-text');
        if (turnText) turnText.textContent = this.oldLog;
        this.gs.alreadyGotOneMore = false;
        this.gs.notify();
    }
}
